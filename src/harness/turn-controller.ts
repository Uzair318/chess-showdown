import type { ChessAgent, MoveRequest, MoveResponse, Side } from "../agent/schemas.js";
import { buildPositionFromMoves, type BoardPosition } from "../chess/board-state.js";
import type { AppConfig } from "../config/schemas.js";
import type { GameLogger } from "../logging/game-log.js";
import type { LichessGameFullEvent, LichessGameStateEvent } from "../lichess/types.js";
import { applyFailurePolicy, type FailurePolicyClient } from "./failure-policy.js";

export interface MoveSubmitClient extends FailurePolicyClient {
  submitMove(gameId: string, move: string, offeringDraw?: boolean): Promise<void>;
}

export type GameIdentity = {
  gameId: string;
  botUsername: string;
  initialFen?: string | null;
  whiteName?: string;
  whiteId?: string;
  blackName?: string;
  blackId?: string;
};

export type TurnState = {
  moves: string;
  whiteMs: number;
  blackMs: number;
  status?: string;
};

export function identityFromGameFull(event: LichessGameFullEvent, botUsername: string): GameIdentity {
  return {
    gameId: event.id,
    botUsername,
    initialFen: event.initialFen,
    whiteName: event.white.name,
    whiteId: event.white.id,
    blackName: event.black.name,
    blackId: event.black.id
  };
}

export function turnStateFromGameFull(event: LichessGameFullEvent): TurnState {
  return {
    moves: event.state.moves,
    whiteMs: event.state.wtime ?? 0,
    blackMs: event.state.btime ?? 0,
    status: event.state.status
  };
}

export function turnStateFromGameState(event: LichessGameStateEvent): TurnState {
  return {
    moves: event.moves,
    whiteMs: event.wtime ?? 0,
    blackMs: event.btime ?? 0,
    status: event.status
  };
}

export function botSide(identity: GameIdentity): Side {
  const expected = identity.botUsername.toLowerCase();
  const whiteCandidates = [identity.whiteName, identity.whiteId].filter(Boolean).map((value) => value!.toLowerCase());
  const blackCandidates = [identity.blackName, identity.blackId].filter(Boolean).map((value) => value!.toLowerCase());

  if (whiteCandidates.includes(expected)) {
    return "white";
  }
  if (blackCandidates.includes(expected)) {
    return "black";
  }

  throw new Error(`Bot username ${identity.botUsername} was not found in game ${identity.gameId}`);
}

export function buildMoveRequest(input: {
  identity: GameIdentity;
  state: TurnState;
  side: Side;
}): MoveRequest {
  const position = buildPositionFromMoves({
    initialFen: input.identity.initialFen,
    moves: input.state.moves
  });

  return moveRequestFromPosition({
    gameId: input.identity.gameId,
    side: input.side,
    position,
    whiteMs: input.state.whiteMs,
    blackMs: input.state.blackMs
  });
}

export function moveRequestFromPosition(input: {
  gameId: string;
  side: Side;
  position: BoardPosition;
  whiteMs: number;
  blackMs: number;
}): MoveRequest {
  return {
    schemaVersion: 1,
    gameId: input.gameId,
    side: input.side,
    fen: input.position.fen,
    pgn: input.position.pgn,
    legalMoves: input.position.legalMoves,
    clock: {
      whiteMs: input.whiteMs,
      blackMs: input.blackMs
    },
    lastMove: input.position.lastMove,
    moveNumber: input.position.moveNumber
  };
}

export async function playTurnIfNeeded(input: {
  client: MoveSubmitClient;
  agent: ChessAgent;
  config: AppConfig;
  identity: GameIdentity;
  state: TurnState;
  logger: GameLogger;
}): Promise<"played" | "not-our-turn" | "game-over"> {
  const { client, agent, config, identity, state, logger } = input;
  if (state.status && state.status !== "started") {
    await logger.log({ type: "game.status", gameId: identity.gameId, status: state.status });
    return "game-over";
  }

  const side = botSide(identity);
  const request = buildMoveRequest({ identity, state, side });
  const turnSide = request.fen.split(" ")[1] === "w" ? "white" : "black";

  if (turnSide !== side) {
    return "not-our-turn";
  }

  await logger.log({ type: "agent.request", gameId: identity.gameId, request });
  const response = await askAgentForLegalResponse({ agent, config, request, logger });

  if (response.resign) {
    await logger.log({ type: "agent.resigned", gameId: identity.gameId, response });
    await client.resignGame(identity.gameId);
    return "played";
  }

  if (!response.move || !request.legalMoves.includes(response.move)) {
    await applyFailurePolicy({
      client,
      config,
      gameId: identity.gameId,
      logger,
      reason: "agent_returned_no_legal_move_after_retry"
    });
    return "played";
  }

  await client.submitMove(identity.gameId, response.move, response.offerDraw);
  await logger.log({
    type: "move.submitted",
    gameId: identity.gameId,
    move: response.move,
    offerDraw: response.offerDraw,
    commentary: response.commentary
  });
  return "played";
}

async function askAgentForLegalResponse(input: {
  agent: ChessAgent;
  config: AppConfig;
  request: MoveRequest;
  logger: GameLogger;
}): Promise<MoveResponse> {
  const { agent, config, request, logger } = input;
  const attempts = config.agent.retryLimit + 1;

  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    const result = await agent.chooseMove(request);

    if (!result.ok) {
      await logger.log({
        type: "agent.error",
        gameId: request.gameId,
        attempt,
        reason: result.reason,
        message: result.message,
        stdout: result.stdout,
        stderr: result.stderr
      });
      continue;
    }

    await logger.log({
      type: "agent.response",
      gameId: request.gameId,
      attempt,
      response: result.response,
      stderr: result.stderr
    });

    if (result.response.resign || (result.response.move && request.legalMoves.includes(result.response.move))) {
      return result.response;
    }

    await logger.log({
      type: "agent.illegal_move",
      gameId: request.gameId,
      attempt,
      move: result.response.move
    });
  }

  return {
    resign: false,
    offerDraw: false,
    commentary: "No legal move after retries."
  };
}
