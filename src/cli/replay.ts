import { readFileSync } from "node:fs";
import { getFlagValue } from "./args.js";

export async function runReplay(args: string[]): Promise<void> {
  const logPath = getFlagValue(args, "log");
  if (!logPath) {
    throw new Error("Usage: npm run replay -- --log logs/game-id.jsonl");
  }

  const lines = readFileSync(logPath, "utf8")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  for (const line of lines) {
    const entry = JSON.parse(line) as { type?: string; move?: string; status?: string; at?: string };
    if (entry.type === "move.submitted") {
      console.log(`${entry.at ?? ""} move ${entry.move}`);
    } else if (entry.type === "game.status") {
      console.log(`${entry.at ?? ""} status ${entry.status}`);
    }
  }

  console.log(`Read ${lines.length} log entries.`);
}
