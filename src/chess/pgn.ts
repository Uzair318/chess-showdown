import { buildPositionFromMoves } from "./board-state.js";

export function pgnFromUciMoves(moves: string, initialFen?: string | null): string {
  return buildPositionFromMoves({ moves, initialFen }).pgn;
}
