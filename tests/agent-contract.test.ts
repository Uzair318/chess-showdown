import { describe, expect, it } from "vitest";
import { parseMoveResponse } from "../src/agent/response-parser.js";
import { MoveRequestSchema } from "../src/agent/schemas.js";

describe("agent contract", () => {
  it("accepts a valid MoveRequest", () => {
    const result = MoveRequestSchema.safeParse({
      schemaVersion: 1,
      gameId: "abc123",
      side: "white",
      fen: "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
      pgn: "",
      legalMoves: ["e2e4", "d2d4"],
      clock: {
        whiteMs: 300000,
        blackMs: 300000
      },
      lastMove: null,
      moveNumber: 1
    });

    expect(result.success).toBe(true);
  });

  it("parses a valid MoveResponse", () => {
    const result = parseMoveResponse('{"move":"e2e4","resign":false,"offerDraw":false}');

    expect(result).toEqual({
      ok: true,
      response: {
        move: "e2e4",
        resign: false,
        offerDraw: false
      }
    });
  });

  it("rejects prose around JSON", () => {
    const result = parseMoveResponse('Here is my move:\n{"move":"e2e4"}');

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.reason).toBe("invalid-json");
    }
  });

  it("rejects a response without move or resign", () => {
    const result = parseMoveResponse('{"commentary":"thinking"}');

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.reason).toBe("invalid-shape");
    }
  });
});
