import { Chess } from "chess.js";
import type { ChessAgent, MoveRequest, MoveResponse, Side } from "../agent/schemas.js";
import { applyUciMove, moveToUci } from "../chess/legal-moves.js";
import type { GameLogger } from "../logging/game-log.js";

export type LocalAgentSeat = {
  name: string;
  agent: ChessAgent;
  retryLimit: number;
};

export type LocalMatchOptions = {
  gameId: string;
  white: LocalAgentSeat;
  black: LocalAgentSeat;
  maxPlies: number;
  initialFen?: string;
  logger: GameLogger;
};

export type LocalMatchResult = {
  gameId: string;
  result: "white" | "black" | "draw" | "max-plies";
  reason: string;
  moves: string[];
  pgn: string;
  finalFen: string;
};

export async function runLocalMatch(options: LocalMatchOptions): Promise<LocalMatchResult> {
  const chess = options.initialFen ? new Chess(options.initialFen) : new Chess();
  const moves: string[] = [];

  await options.logger.log({
    type: "local_match.started",
    gameId: options.gameId,
    white: options.white.name,
    black: options.black.name
  });

  while (!chess.isGameOver() && moves.length < options.maxPlies) {
    const side: Side = chess.turn() === "w" ? "white" : "black";
    const seat = side === "white" ? options.white : options.black;
    const request = buildLocalMoveRequest({
      gameId: options.gameId,
      side,
      chess,
      moves
    });

    await options.logger.log({
      type: "local_match.agent_request",
      gameId: options.gameId,
      side,
      agent: seat.name,
      request
    });

    const response = await askLocalAgent({
      seat,
      request,
      logger: options.logger
    });

    if (!response || response.resign) {
      return finishLocalMatch({
        gameId: options.gameId,
        result: side === "white" ? "black" : "white",
        reason: response?.resign ? `${side}_resigned` : `${side}_failed_to_return_legal_move`,
        moves,
        chess,
        logger: options.logger
      });
    }

    if (!response.move || !request.legalMoves.includes(response.move)) {
      return finishLocalMatch({
        gameId: options.gameId,
        result: side === "white" ? "black" : "white",
        reason: `${side}_returned_illegal_move`,
        moves,
        chess,
        logger: options.logger
      });
    }

    applyUciMove(chess, response.move);
    moves.push(response.move);
    await options.logger.log({
      type: "local_match.move",
      gameId: options.gameId,
      side,
      agent: seat.name,
      move: response.move,
      commentary: response.commentary
    });
  }

  if (chess.isCheckmate()) {
    const sideToMove: Side = chess.turn() === "w" ? "white" : "black";
    return finishLocalMatch({
      gameId: options.gameId,
      result: sideToMove === "white" ? "black" : "white",
      reason: "checkmate",
      moves,
      chess,
      logger: options.logger
    });
  }

  if (chess.isGameOver()) {
    return finishLocalMatch({
      gameId: options.gameId,
      result: "draw",
      reason: drawReason(chess),
      moves,
      chess,
      logger: options.logger
    });
  }

  return finishLocalMatch({
    gameId: options.gameId,
    result: "max-plies",
    reason: `stopped_after_${options.maxPlies}_plies`,
    moves,
    chess,
    logger: options.logger
  });
}

function buildLocalMoveRequest(input: {
  gameId: string;
  side: Side;
  chess: Chess;
  moves: string[];
}): MoveRequest {
  return {
    schemaVersion: 1,
    gameId: input.gameId,
    side: input.side,
    fen: input.chess.fen(),
    pgn: input.chess.pgn(),
    legalMoves: input.chess.moves({ verbose: true }).map(moveToUci),
    clock: {
      whiteMs: 300000,
      blackMs: 300000
    },
    lastMove: input.moves.at(-1) ?? null,
    moveNumber: Math.floor(input.moves.length / 2) + 1
  };
}

async function askLocalAgent(input: {
  seat: LocalAgentSeat;
  request: MoveRequest;
  logger: GameLogger;
}): Promise<MoveResponse | null> {
  const attempts = input.seat.retryLimit + 1;

  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    const result = await input.seat.agent.chooseMove(input.request);
    if (!result.ok) {
      await input.logger.log({
        type: "local_match.agent_error",
        gameId: input.request.gameId,
        side: input.request.side,
        agent: input.seat.name,
        attempt,
        reason: result.reason,
        message: result.message
      });
      continue;
    }

    await input.logger.log({
      type: "local_match.agent_response",
      gameId: input.request.gameId,
      side: input.request.side,
      agent: input.seat.name,
      attempt,
      response: result.response
    });

    if (result.response.resign || (result.response.move && input.request.legalMoves.includes(result.response.move))) {
      return result.response;
    }
  }

  return null;
}

async function finishLocalMatch(input: {
  gameId: string;
  result: LocalMatchResult["result"];
  reason: string;
  moves: string[];
  chess: Chess;
  logger: GameLogger;
}): Promise<LocalMatchResult> {
  const result = {
    gameId: input.gameId,
    result: input.result,
    reason: input.reason,
    moves: input.moves,
    pgn: input.chess.pgn(),
    finalFen: input.chess.fen()
  };

  await input.logger.log({
    type: "local_match.finished",
    ...result
  });

  return result;
}

function drawReason(chess: Chess): string {
  if (chess.isStalemate()) {
    return "stalemate";
  }
  if (chess.isThreefoldRepetition()) {
    return "threefold_repetition";
  }
  if (chess.isInsufficientMaterial()) {
    return "insufficient_material";
  }
  if (chess.isDraw()) {
    return "draw";
  }
  return "game_over";
}
