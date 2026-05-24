import { describe, expect, it } from "vitest";
import { buildPositionFromMoves } from "../src/chess/board-state.js";
import { isLegalUciMove, legalMovesForFen } from "../src/chess/legal-moves.js";

describe("legal move validation", () => {
  it("includes e2e4 in the starting position", () => {
    const moves = legalMovesForFen("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1");

    expect(moves).toContain("e2e4");
  });

  it("rejects illegal UCI moves", () => {
    expect(isLegalUciMove("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1", "e2e5")).toBe(false);
  });

  it("builds board state from Lichess UCI move history", () => {
    const position = buildPositionFromMoves({ moves: "e2e4 c7c5" });

    expect(position.turn).toBe("white");
    expect(position.lastMove).toBe("c7c5");
    expect(position.legalMoves).toContain("g1f3");
  });
});
