import { mkdirSync, appendFileSync } from "node:fs";
import { join } from "node:path";
import { redactSecrets } from "./redact.js";

export type LogEntry = {
  type: string;
  gameId?: string;
  [key: string]: unknown;
};

export interface GameLogger {
  log(entry: LogEntry): void | Promise<void>;
}

export class JsonlGameLogger implements GameLogger {
  constructor(
    private readonly directory: string,
    private readonly gameId: string
  ) {
    mkdirSync(directory, { recursive: true });
  }

  log(entry: LogEntry): void {
    const redacted = redactSecrets(entry) as Record<string, unknown>;
    const payload = {
      at: new Date().toISOString(),
      gameId: this.gameId,
      ...redacted
    };
    appendFileSync(join(this.directory, `${this.gameId}.jsonl`), `${JSON.stringify(payload)}\n`);
  }
}

export class ConsoleLogger implements GameLogger {
  log(entry: LogEntry): void {
    const redacted = redactSecrets(entry) as Record<string, unknown>;
    console.log(JSON.stringify({ at: new Date().toISOString(), ...redacted }));
  }
}

export class NullLogger implements GameLogger {
  log(): void {
    // Intentionally empty for tests.
  }
}
