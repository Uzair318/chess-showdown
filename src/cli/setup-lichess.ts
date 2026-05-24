import { createInterface } from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import { LichessClient } from "../lichess/client.js";
import { loadEnvFile } from "../config/load-config.js";
import { hasFlag } from "./args.js";

export async function runSetupLichess(args: string[]): Promise<void> {
  loadEnvFile();

  console.log("Lichess setup");
  console.log("");
  console.log("1. Create a fresh Lichess account that has never played games.");
  console.log("2. Create a personal access token with bot:play.");
  console.log("3. Put the token in .env as LICHESS_TOKEN=...");
  console.log("4. Run this command with --upgrade when you are ready to convert the account to a bot.");
  console.log("");
  console.log("Warning: Lichess bot account upgrade is irreversible.");

  const token = process.env.LICHESS_TOKEN;
  if (!token) {
    console.log("");
    console.log("No LICHESS_TOKEN found. Add one to .env, then rerun setup.");
    process.exitCode = 1;
    return;
  }

  const client = new LichessClient(token);
  const account = await client.getAccount();
  console.log(`Token works for ${account.username}${account.title ? ` (${account.title})` : ""}.`);

  if (account.title === "BOT") {
    console.log("This account is already a bot.");
    return;
  }

  if (!hasFlag(args, "upgrade")) {
    console.log("Run `npm run setup:lichess -- --upgrade` to perform the irreversible bot upgrade.");
    return;
  }

  const rl = createInterface({ input, output });
  const confirmation = await rl.question(`Type UPGRADE ${account.username} to confirm: `);
  rl.close();

  if (confirmation !== `UPGRADE ${account.username}`) {
    console.log("Upgrade cancelled.");
    process.exitCode = 1;
    return;
  }

  await client.upgradeBotAccount();
  console.log("Bot upgrade request completed. Run `npm run doctor` to verify status.");
}
