import type { AppConfig } from "../config/schemas.js";
import type { GameLogger } from "../logging/game-log.js";
import type { LichessChallengeEvent } from "../lichess/types.js";

export interface ChallengeClient {
  acceptChallenge(challengeId: string): Promise<void>;
  declineChallenge(challengeId: string, reason?: string): Promise<void>;
}

export function shouldAcceptChallenge(event: LichessChallengeEvent, config: AppConfig): boolean {
  const challenger = event.challenge.challenger.name ?? event.challenge.challenger.id ?? "";
  const allowlist = config.acceptChallengesFrom.map((name) => name.toLowerCase());
  return allowlist.includes(challenger.toLowerCase());
}

export async function handleChallengeEvent(input: {
  client: ChallengeClient;
  event: LichessChallengeEvent;
  config: AppConfig;
  logger: GameLogger;
}): Promise<"accepted" | "declined"> {
  const { client, event, config, logger } = input;
  const challenger = event.challenge.challenger.name ?? event.challenge.challenger.id ?? "unknown";

  if (shouldAcceptChallenge(event, config)) {
    await client.acceptChallenge(event.challenge.id);
    await logger.log({
      type: "challenge.accepted",
      challengeId: event.challenge.id,
      challenger
    });
    return "accepted";
  }

  await client.declineChallenge(event.challenge.id, "generic");
  await logger.log({
    type: "challenge.declined",
    challengeId: event.challenge.id,
    challenger,
    reason: "challenger_not_allowlisted"
  });
  return "declined";
}
