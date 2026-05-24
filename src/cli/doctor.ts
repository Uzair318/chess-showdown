import { access } from "node:fs/promises";
import { resolve } from "node:path";
import { CommandAgent } from "../agent/command-agent.js";
import { LichessClient, LichessHttpError } from "../lichess/client.js";
import { buildPositionFromMoves } from "../chess/board-state.js";
import { moveRequestFromPosition } from "../harness/turn-controller.js";
import { loadConfig } from "../config/load-config.js";

type Check = {
  name: string;
  ok: boolean;
  detail: string;
};

export async function runDoctor(): Promise<void> {
  const checks: Check[] = [];

  checks.push({
    name: "node",
    ok: Number(process.versions.node.split(".")[0]) >= 20,
    detail: `Node ${process.versions.node}`
  });

  let loaded: ReturnType<typeof loadConfig> | undefined;
  try {
    loaded = loadConfig();
    checks.push({ name: "config", ok: true, detail: loaded.configPath });
  } catch (error) {
    checks.push({ name: "config", ok: false, detail: messageFromError(error) });
  }

  const token = process.env.LICHESS_TOKEN;
  checks.push({
    name: "lichess token",
    ok: Boolean(token),
    detail: token ? "LICHESS_TOKEN is set" : "Set LICHESS_TOKEN in .env"
  });

  if (loaded) {
    const agentCwd = resolve(process.cwd(), loaded.config.agent.cwd);
    try {
      await access(agentCwd);
      checks.push({ name: "agent cwd", ok: true, detail: agentCwd });
    } catch {
      checks.push({ name: "agent cwd", ok: false, detail: `Missing ${agentCwd}` });
    }

    const position = buildPositionFromMoves({ moves: "" });
    const request = moveRequestFromPosition({
      gameId: "doctor",
      side: "white",
      position,
      whiteMs: 300000,
      blackMs: 300000
    });

    const agent = new CommandAgent(loaded.config.agent);
    const result = await agent.chooseMove(request);
    checks.push({
      name: "agent command",
      ok: result.ok && Boolean(result.response.move && request.legalMoves.includes(result.response.move)),
      detail: result.ok ? `returned ${result.response.move ?? "resign"}` : result.message
    });
  }

  if (token) {
    try {
      const account = await new LichessClient(token).getAccount();
      checks.push({
        name: "lichess account",
        ok: true,
        detail: `${account.username}${account.title ? ` (${account.title})` : ""}`
      });
      checks.push({
        name: "bot status",
        ok: account.title === "BOT",
        detail: account.title === "BOT" ? "Account is a bot" : "Account is not upgraded to bot"
      });
    } catch (error) {
      checks.push({
        name: "lichess account",
        ok: false,
        detail:
          error instanceof LichessHttpError
            ? `HTTP ${error.status}: ${error.body || error.message}`
            : messageFromError(error)
      });
    }
  }

  for (const check of checks) {
    console.log(`${check.ok ? "PASS" : "FAIL"} ${check.name}: ${check.detail}`);
  }

  if (checks.some((check) => !check.ok)) {
    process.exitCode = 1;
  }
}

function messageFromError(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
