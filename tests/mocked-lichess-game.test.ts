import { describe, expect, it, vi } from "vitest";
import type { ChessAgent } from "../src/agent/schemas.js";
import type { AppConfig } from "../src/config/schemas.js";
import { runGameStream } from "../src/harness/game-runner.js";
import { NullLogger } from "../src/logging/game-log.js";
import type { LichessGameStreamEvent } from "../src/lichess/types.js";

const config: AppConfig = {
  acceptChallengesFrom: ["friendBot"],
  defaultChallenge: {
    clockLimitSeconds: 300,
    clockIncrementSeconds: 3,
    rated: false,
    variant: "standard",
    color: "random"
  },
  agent: {
    cwd: ".",
    command: "node fake.js",
    timeoutMs: 30000,
    retryLimit: 1
  },
  failurePolicy: "resign",
  logging: {
    directory: "logs"
  },
  fairPlay: {
    engineUse: "forbidden",
    openingBooks: "forbidden",
    tablebases: "forbidden"
  }
};

describe("mocked Lichess game flow", () => {
  it("submits a legal agent move when it is the bot turn", async () => {
    const submitMove = vi.fn(async () => undefined);
    const client = {
      submitMove,
      resignGame: vi.fn(async () => undefined),
      streamBotGame: async function* (): AsyncGenerator<LichessGameStreamEvent> {
        yield {
          type: "gameFull",
          id: "game-1",
          white: {
            name: "ourBot"
          },
          black: {
            name: "friendBot"
          },
          state: {
            moves: "",
            wtime: 300000,
            btime: 300000,
            status: "started"
          }
        };
      }
    };
    const agent: ChessAgent = {
      chooseMove: vi.fn(async () => ({
        ok: true as const,
        response: {
          move: "e2e4",
          resign: false,
          offerDraw: false
        },
        stdout: '{"move":"e2e4"}',
        stderr: ""
      }))
    };

    await runGameStream({
      client,
      gameId: "game-1",
      botUsername: "ourBot",
      config,
      agent,
      logger: new NullLogger()
    });

    expect(submitMove).toHaveBeenCalledWith("game-1", "e2e4", false);
  });

  it("does not submit an illegal move after retries and resigns by policy", async () => {
    const submitMove = vi.fn(async () => undefined);
    const resignGame = vi.fn(async () => undefined);
    const client = {
      submitMove,
      resignGame,
      streamBotGame: async function* (): AsyncGenerator<LichessGameStreamEvent> {
        yield {
          type: "gameFull",
          id: "game-1",
          white: {
            name: "ourBot"
          },
          black: {
            name: "friendBot"
          },
          state: {
            moves: "",
            wtime: 300000,
            btime: 300000,
            status: "started"
          }
        };
      }
    };
    const agent: ChessAgent = {
      chooseMove: vi.fn(async () => ({
        ok: true as const,
        response: {
          move: "e2e5",
          resign: false,
          offerDraw: false
        },
        stdout: '{"move":"e2e5"}',
        stderr: ""
      }))
    };

    await runGameStream({
      client,
      gameId: "game-1",
      botUsername: "ourBot",
      config,
      agent,
      logger: new NullLogger()
    });

    expect(submitMove).not.toHaveBeenCalled();
    expect(resignGame).toHaveBeenCalledWith("game-1");
  });
});
