import { Chess, type Move } from "chess.js";

export function moveToUci(move: Move): string {
  return `${move.from}${move.to}${move.promotion ?? ""}`;
}

export function legalMovesForFen(fen: string): string[] {
  const chess = new Chess(fen);
  return chess.moves({ verbose: true }).map(moveToUci);
}

export function isLegalUciMove(fen: string, move: string): boolean {
  return legalMovesForFen(fen).includes(move);
}

export function applyUciMove(chess: Chess, move: string): void {
  const from = move.slice(0, 2);
  const to = move.slice(2, 4);
  const promotion = move.slice(4, 5) || undefined;
  const result = chess.move({ from, to, promotion });

  if (!result) {
    throw new Error(`Illegal UCI move: ${move}`);
  }
}
