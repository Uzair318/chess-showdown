import { randomUUID } from "node:crypto";
import { CommandAgent } from "../agent/command-agent.js";
import { loadConfig } from "../config/load-config.js";
import { JsonlGameLogger } from "../logging/game-log.js";
import { runLocalMatch } from "../harness/local-match-runner.js";
import { getFlagValue } from "./args.js";

export async function runLocalMatchCli(args: string[]): Promise<void> {
  const { config } = loadConfig();
  const gameId = getFlagValue(args, "game-id") ?? `local-${randomUUID()}`;
  const whiteCommand = getFlagValue(args, "white") ?? config.agent.command;
  const blackCommand = getFlagValue(args, "black") ?? config.agent.command;
  const whiteCwd = getFlagValue(args, "white-cwd") ?? config.agent.cwd;
  const blackCwd = getFlagValue(args, "black-cwd") ?? config.agent.cwd;
  const timeoutMs = Number(getFlagValue(args, "timeout-ms") ?? config.agent.timeoutMs);
  const retryLimit = Number(getFlagValue(args, "retry-limit") ?? config.agent.retryLimit);
  const maxPlies = Number(getFlagValue(args, "max-plies") ?? 160);

  const result = await runLocalMatch({
    gameId,
    maxPlies,
    logger: new JsonlGameLogger(config.logging.directory, gameId),
    white: {
      name: getFlagValue(args, "white-name") ?? "white-agent",
      retryLimit,
      agent: new CommandAgent({
        cwd: whiteCwd,
        command: whiteCommand,
        timeoutMs
      })
    },
    black: {
      name: getFlagValue(args, "black-name") ?? "black-agent",
      retryLimit,
      agent: new CommandAgent({
        cwd: blackCwd,
        command: blackCommand,
        timeoutMs
      })
    }
  });

  console.log(JSON.stringify(result, null, 2));
}
