import type { AppConfig } from "../config/schemas.js";
import type { GameLogger } from "../logging/game-log.js";

export interface FailurePolicyClient {
  resignGame(gameId: string): Promise<void>;
}

export async function applyFailurePolicy(input: {
  client: FailurePolicyClient;
  config: AppConfig;
  gameId: string;
  logger: GameLogger;
  reason: string;
}): Promise<void> {
  const { client, config, gameId, logger, reason } = input;

  await logger.log({
    type: "failure_policy.applied",
    gameId,
    policy: config.failurePolicy,
    reason
  });

  if (config.failurePolicy === "resign") {
    await client.resignGame(gameId);
    return;
  }

  throw new Error(`Aborting game ${gameId}: ${reason}`);
}
