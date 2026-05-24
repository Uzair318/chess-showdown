import { spawn } from "node:child_process";
import { resolve } from "node:path";
import { parseMoveResponse } from "./response-parser.js";
import type { AgentExecutionResult, ChessAgent, MoveRequest } from "./schemas.js";

export type CommandAgentConfig = {
  command: string;
  cwd: string;
  timeoutMs: number;
};

export class CommandAgent implements ChessAgent {
  constructor(private readonly config: CommandAgentConfig) {}

  async chooseMove(request: MoveRequest): Promise<AgentExecutionResult> {
    return runAgentCommand(request, this.config);
  }
}

export async function runAgentCommand(
  request: MoveRequest,
  config: CommandAgentConfig
): Promise<AgentExecutionResult> {
  const cwd = resolve(process.cwd(), config.cwd);

  return new Promise((resolveResult) => {
    const child = spawn(config.command, {
      cwd,
      shell: true,
      stdio: ["pipe", "pipe", "pipe"]
    });

    let stdout = "";
    let stderr = "";
    let settled = false;

    const finish = (result: AgentExecutionResult) => {
      if (settled) {
        return;
      }
      settled = true;
      clearTimeout(timer);
      resolveResult(result);
    };

    const timer = setTimeout(() => {
      child.kill("SIGKILL");
      finish({
        ok: false,
        reason: "timeout",
        message: `Agent command timed out after ${config.timeoutMs}ms`,
        stdout,
        stderr
      });
    }, config.timeoutMs);

    child.stdout.setEncoding("utf8");
    child.stderr.setEncoding("utf8");

    child.stdout.on("data", (chunk: string) => {
      stdout += chunk;
    });

    child.stderr.on("data", (chunk: string) => {
      stderr += chunk;
    });

    child.on("error", (error) => {
      finish({
        ok: false,
        reason: "exit",
        message: error.message,
        stdout,
        stderr
      });
    });

    child.on("close", (code) => {
      if (settled) {
        return;
      }

      if (code !== 0) {
        finish({
          ok: false,
          reason: "exit",
          message: `Agent command exited with code ${code}`,
          stdout,
          stderr
        });
        return;
      }

      const parsed = parseMoveResponse(stdout);
      if (!parsed.ok) {
        finish({
          ok: false,
          reason: parsed.reason,
          message: parsed.message,
          stdout,
          stderr
        });
        return;
      }

      finish({
        ok: true,
        response: parsed.response,
        stdout,
        stderr
      });
    });

    child.stdin.end(`${JSON.stringify(request)}\n`);
  });
}
