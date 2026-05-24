import { Chess } from "chess.js";
import { applyUciMove, moveToUci } from "./legal-moves.js";
import type { Side } from "../agent/schemas.js";

export type BoardPosition = {
  fen: string;
  pgn: string;
  legalMoves: string[];
  turn: Side;
  moveNumber: number;
  lastMove: string | null;
};

export function buildPositionFromMoves(input: { initialFen?: string | null; moves: string }): BoardPosition {
  const chess =
    input.initialFen && input.initialFen !== "startpos" ? new Chess(input.initialFen) : new Chess();
  const moves = splitMoveList(input.moves);

  for (const move of moves) {
    applyUciMove(chess, move);
  }

  return {
    fen: chess.fen(),
    pgn: chess.pgn(),
    legalMoves: chess.moves({ verbose: true }).map(moveToUci),
    turn: chess.turn() === "w" ? "white" : "black",
    moveNumber: Math.floor(moves.length / 2) + 1,
    lastMove: moves.at(-1) ?? null
  };
}

export function splitMoveList(moves: string): string[] {
  return moves
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}
