import { runChallenge } from "./challenge.js";
import { runDoctor } from "./doctor.js";
import { runLocalMatchCli } from "./local-match.js";
import { runViewLocal } from "./view-local.js";
import { runPlay } from "./play.js";
import { runReplay } from "./replay.js";
import { runSetupLichess } from "./setup-lichess.js";
import { runTestAgent } from "./test-agent.js";

const [command, ...args] = process.argv.slice(2);

try {
  switch (command) {
    case "setup:lichess":
      await runSetupLichess(args);
      break;
    case "doctor":
      await runDoctor();
      break;
    case "play":
      await runPlay();
      break;
    case "challenge":
      await runChallenge(args);
      break;
    case "test-agent":
      await runTestAgent(args);
      break;
    case "local:match":
      await runLocalMatchCli(args);
      break;
    case "local:view":
      await runViewLocal(args);
      break;
    case "replay":
      await runReplay(args);
      break;
    default:
      console.error(`Unknown command: ${command ?? "(none)"}`);
      console.error("Commands: setup:lichess, doctor, play, challenge, test-agent, local:match, local:view, replay");
      process.exitCode = 1;
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}
