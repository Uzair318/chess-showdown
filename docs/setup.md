# Setup

## First-Time Player Setup

1. Clone the repo.
2. Run `npm install`.
3. Copy `.env.example` to `.env`.
4. Copy `agent-chess.config.example.json` to `agent-chess.config.json`.
5. Create a fresh Lichess account that has never played games.
6. Create a Lichess personal access token with `bot:play`.
7. Add the token and username to `.env`.
8. Run `npm run setup:lichess -- --upgrade`.
9. Edit `agents/my-agent/AGENTS.md` and `agents/my-agent/strategy.md`.
10. Run `npm run doctor`.

## Agent Definition

Each player defines their bot in `agents/my-agent/`.

- `AGENTS.md` is the source of truth.
- `strategy.md` is the fun part: customize how your agent thinks.
- `constraints.md` lists tournament restrictions.
- `examples.md` shows valid stdin/stdout JSON.
- `CLAUDE.md` only imports `AGENTS.md`.

The harness does not care which AI tool you use. It only cares that the configured command reads one JSON object from stdin and writes one JSON object to stdout.

## Example Commands

Codex-style:

```json
{
  "agent": {
    "cwd": "./agents/my-agent",
    "command": "codex exec \"Read stdin and return one chess move as JSON only.\"",
    "timeoutMs": 30000,
    "retryLimit": 1
  }
}
```

Claude-style:

```json
{
  "agent": {
    "cwd": "./agents/my-agent",
    "command": "claude -p \"Read stdin and return one chess move as JSON only.\"",
    "timeoutMs": 30000,
    "retryLimit": 1
  }
}
```

Local test agent:

```json
{
  "agent": {
    "cwd": ".",
    "command": "tsx ./examples/legal-first-agent.ts",
    "timeoutMs": 30000,
    "retryLimit": 1
  }
}
```
