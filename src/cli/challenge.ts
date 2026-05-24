import { loadConfig } from "../config/load-config.js";
import { LichessClient } from "../lichess/client.js";
import { getFlagValue, parseClock } from "./args.js";

export async function runChallenge(args: string[]): Promise<void> {
  const { config } = loadConfig();
  const token = process.env.LICHESS_TOKEN;
  if (!token) {
    throw new Error("Set LICHESS_TOKEN in .env before creating a challenge");
  }

  const opponent = getFlagValue(args, "opponent");
  if (!opponent) {
    throw new Error("Usage: npm run challenge -- --opponent friendBot --clock 300+3");
  }

  const clock = parseClock(getFlagValue(args, "clock"), {
    limit: config.defaultChallenge.clockLimitSeconds,
    increment: config.defaultChallenge.clockIncrementSeconds
  });

  const response = await new LichessClient(token).createChallenge({
    opponent,
    clockLimitSeconds: clock.limit,
    clockIncrementSeconds: clock.increment,
    rated: config.defaultChallenge.rated,
    variant: config.defaultChallenge.variant,
    color: config.defaultChallenge.color
  });

  console.log(JSON.stringify(response, null, 2));
}
