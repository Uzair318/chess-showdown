import { CommandAgent } from "../agent/command-agent.js";
import { buildPositionFromMoves } from "../chess/board-state.js";
import { loadConfig } from "../config/load-config.js";
import { moveRequestFromPosition } from "../harness/turn-controller.js";
import { getFlagValue } from "./args.js";

export async function runTestAgent(args: string[]): Promise<void> {
  const { config } = loadConfig();
  const positionArg = getFlagValue(args, "position") ?? "startpos";
  const movesArg = getFlagValue(args, "moves") ?? "";

  const position =
    positionArg === "startpos"
      ? buildPositionFromMoves({ moves: movesArg })
      : buildPositionFromMoves({ initialFen: positionArg, moves: movesArg });

  const request = moveRequestFromPosition({
    gameId: "local-test",
    side: position.turn,
    position,
    whiteMs: 300000,
    blackMs: 300000
  });

  const result = await new CommandAgent(config.agent).chooseMove(request);

  if (!result.ok) {
    console.error(result.message);
    if (result.stderr) {
      console.error(result.stderr);
    }
    process.exitCode = 1;
    return;
  }

  const move = result.response.move;
  if (result.response.resign) {
    console.log(JSON.stringify({ ok: true, response: result.response }, null, 2));
    return;
  }

  if (!move || !request.legalMoves.includes(move)) {
    console.error(`Agent returned illegal move ${move ?? "(none)"}`);
    process.exitCode = 1;
    return;
  }

  console.log(JSON.stringify({ ok: true, response: result.response }, null, 2));
}
