import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { AppConfigSchema, type AppConfig } from "./schemas.js";

export type LoadedConfig = {
  config: AppConfig;
  configPath: string;
};

export function loadEnvFile(path = ".env"): void {
  const envPath = resolve(process.cwd(), path);
  if (!existsSync(envPath)) {
    return;
  }

  const lines = readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) {
      continue;
    }

    const separatorIndex = trimmed.indexOf("=");
    if (separatorIndex === -1) {
      continue;
    }

    const key = trimmed.slice(0, separatorIndex).trim();
    const value = trimmed.slice(separatorIndex + 1).trim().replace(/^["']|["']$/g, "");
    if (!(key in process.env)) {
      process.env[key] = value;
    }
  }
}

export function loadConfig(configPath?: string): LoadedConfig {
  loadEnvFile();

  const resolvedPath = resolve(
    process.cwd(),
    configPath ??
      (existsSync(resolve(process.cwd(), "agent-chess.config.json"))
        ? "agent-chess.config.json"
        : "agent-chess.config.example.json")
  );

  const raw = readFileSync(resolvedPath, "utf8");
  const parsed = AppConfigSchema.safeParse(JSON.parse(raw));

  if (!parsed.success) {
    throw new Error(
      `Invalid config at ${resolvedPath}: ${parsed.error.issues
        .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
        .join("; ")}`
    );
  }

  return {
    config: parsed.data,
    configPath: resolvedPath
  };
}
