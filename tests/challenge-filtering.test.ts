import { describe, expect, it, vi } from "vitest";
import { handleChallengeEvent, shouldAcceptChallenge } from "../src/harness/challenge-runner.js";
import { NullLogger } from "../src/logging/game-log.js";
import type { AppConfig } from "../src/config/schemas.js";
import type { LichessChallengeEvent } from "../src/lichess/types.js";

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

function challengeFrom(name: string): LichessChallengeEvent {
  return {
    type: "challenge",
    challenge: {
      id: "challenge-1",
      challenger: {
        name
      }
    }
  };
}

describe("challenge filtering", () => {
  it("accepts allowlisted challengers", () => {
    expect(shouldAcceptChallenge(challengeFrom("friendBot"), config)).toBe(true);
  });

  it("declines unknown challengers", () => {
    expect(shouldAcceptChallenge(challengeFrom("unknownBot"), config)).toBe(false);
  });

  it("calls accept endpoint for allowlisted challengers", async () => {
    const client = {
      acceptChallenge: vi.fn(async () => undefined),
      declineChallenge: vi.fn(async () => undefined)
    };

    await handleChallengeEvent({
      client,
      event: challengeFrom("friendBot"),
      config,
      logger: new NullLogger()
    });

    expect(client.acceptChallenge).toHaveBeenCalledWith("challenge-1");
    expect(client.declineChallenge).not.toHaveBeenCalled();
  });

  it("calls decline endpoint for non-allowlisted challengers", async () => {
    const client = {
      acceptChallenge: vi.fn(async () => undefined),
      declineChallenge: vi.fn(async () => undefined)
    };

    await handleChallengeEvent({
      client,
      event: challengeFrom("unknownBot"),
      config,
      logger: new NullLogger()
    });

    expect(client.acceptChallenge).not.toHaveBeenCalled();
    expect(client.declineChallenge).toHaveBeenCalledWith("challenge-1", "generic");
  });
});
