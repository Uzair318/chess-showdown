import { writeLocalViewer } from "../viewer/local-viewer.js";
import { getFlagValue, hasFlag } from "./args.js";

export async function runViewLocal(args: string[]): Promise<void> {
  const logPath = getFlagValue(args, "log");
  if (!logPath) {
    throw new Error("Usage: npm run local:view -- --log logs/local-demo.jsonl");
  }

  const outputPath = writeLocalViewer({
    logPath,
    outputPath: getFlagValue(args, "out"),
    live: hasFlag(args, "live")
  });

  console.log(`Wrote ${outputPath}`);
}
