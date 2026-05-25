import { describe, expect, it, vi } from "vitest";
import type { ChessAgent } from "../src/agent/schemas.js";
import { runLocalMatch } from "../src/harness/local-match-runner.js";
import { NullLogger } from "../src/logging/game-log.js";

describe("local match runner", () => {
  it("runs two local agents through the MoveRequest contract", async () => {
    const white: ChessAgent = {
      chooseMove: vi.fn(async (request) => ({
        ok: true as const,
        response: {
          move: request.legalMoves.includes("e2e4") ? "e2e4" : request.legalMoves[0],
          resign: false,
          offerDraw: false
        },
        stdout: "{}",
        stderr: ""
      }))
    };
    const black: ChessAgent = {
      chooseMove: vi.fn(async (request) => ({
        ok: true as const,
        response: {
          move: request.legalMoves.includes("c7c5") ? "c7c5" : request.legalMoves[0],
          resign: false,
          offerDraw: false
        },
        stdout: "{}",
        stderr: ""
      }))
    };

    const result = await runLocalMatch({
      gameId: "local-test",
      white: {
        name: "white",
        agent: white,
        retryLimit: 0
      },
      black: {
        name: "black",
        agent: black,
        retryLimit: 0
      },
      maxPlies: 2,
      logger: new NullLogger()
    });

    expect(result.result).toBe("max-plies");
    expect(result.moves).toEqual(["e2e4", "c7c5"]);
    expect(white.chooseMove).toHaveBeenCalledWith(expect.objectContaining({ side: "white" }));
    expect(black.chooseMove).toHaveBeenCalledWith(expect.objectContaining({ side: "black" }));
  });

  it("awards the game to the opponent when an agent returns illegal moves", async () => {
    const illegalAgent: ChessAgent = {
      chooseMove: vi.fn(async () => ({
        ok: true as const,
        response: {
          move: "e2e5",
          resign: false,
          offerDraw: false
        },
        stdout: "{}",
        stderr: ""
      }))
    };
    const legalAgent: ChessAgent = {
      chooseMove: vi.fn(async (request) => ({
        ok: true as const,
        response: {
          move: request.legalMoves[0],
          resign: false,
          offerDraw: false
        },
        stdout: "{}",
        stderr: ""
      }))
    };

    const result = await runLocalMatch({
      gameId: "illegal-test",
      white: {
        name: "illegal-white",
        agent: illegalAgent,
        retryLimit: 0
      },
      black: {
        name: "legal-black",
        agent: legalAgent,
        retryLimit: 0
      },
      maxPlies: 10,
      logger: new NullLogger()
    });

    expect(result.result).toBe("black");
    expect(result.reason).toBe("white_failed_to_return_legal_move");
    expect(result.moves).toEqual([]);
  });
});
