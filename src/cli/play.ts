import { CommandAgent } from "../agent/command-agent.js";
import { loadConfig } from "../config/load-config.js";
import { handleChallengeEvent } from "../harness/challenge-runner.js";
import { runGameStream } from "../harness/game-runner.js";
import { ConsoleLogger, JsonlGameLogger } from "../logging/game-log.js";
import { LichessClient } from "../lichess/client.js";
import { lichessGameUrl } from "../lichess/game-url.js";
import { isChallengeEvent, isGameStartEvent } from "../lichess/types.js";

export async function runPlay(): Promise<void> {
  const { config } = loadConfig();
  const token = process.env.LICHESS_TOKEN;
  const botUsername = process.env.BOT_USERNAME;

  if (!token) {
    throw new Error("Set LICHESS_TOKEN in .env before running play");
  }
  if (!botUsername) {
    throw new Error("Set BOT_USERNAME in .env before running play");
  }

  const client = new LichessClient(token);
  const consoleLogger = new ConsoleLogger();
  console.log("Listening for Lichess bot events...");

  for await (const event of client.streamIncomingEvents()) {
    if (isChallengeEvent(event)) {
      await handleChallengeEvent({
        client,
        event,
        config,
        logger: consoleLogger
      });
    }

    if (isGameStartEvent(event)) {
      const gameId = event.game.id;
      console.log(`Game started: ${lichessGameUrl(gameId)}`);
      const gameLogger = new JsonlGameLogger(config.logging.directory, gameId);
      await runGameStream({
        client,
        gameId,
        botUsername,
        config,
        agent: new CommandAgent(config.agent),
        logger: gameLogger
      });
    }
  }
}
