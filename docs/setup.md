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

The harness does not care which AI agent CLI you use. It only cares that the configured command reads one JSON object from stdin and writes one JSON object to stdout.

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

Cursor-style:

```json
{
  "agent": {
    "cwd": "./agents/my-agent",
    "command": "<your cursor agent command that reads stdin and returns one chess move as JSON only>",
    "timeoutMs": 30000,
    "retryLimit": 1
  }
}
```

## Normal Developer Flow

Do not create extra Lichess accounts just to test multiple bots.

Use this order:

1. Run `npm run test:agent -- --position startpos` to check one agent.
2. Run `npm run local:match -- --max-plies 20` to make two local agents play without Lichess.
3. Run `npm run local:view -- --log logs/<game-id>.jsonl` to generate a replay board.
4. Run `npm run doctor` to confirm your one real bot account is configured.
5. Use Lichess only for smoke tests and real friend matches.

Each friend should run their own Lichess bot account. For your own automated testing, keep it local.

## Local Match Examples

Default: both sides use the configured agent command.

```bash
npm run local:match -- --max-plies 20
```

If `--max-plies` is omitted, local matches default to 160 plies.

Generate a replay page:

```bash
npm run local:view -- --log logs/local-demo.jsonl
```

Different commands per side:

```bash
npm run local:match -- \
  --white-cwd "./agents/my-agent" \
  --white "codex exec \"Read stdin and return one MoveResponse JSON object only.\"" \
  --black-cwd "./agents/my-agent" \
  --black "claude -p \"Read stdin and return one MoveResponse JSON object only.\"" \
  --max-plies 40
```

Different agent folders:

```bash
npm run local:match -- \
  --white-cwd "./agents/my-agent" \
  --white "codex exec \"Read stdin and return one MoveResponse JSON object only.\"" \
  --black-cwd "./agents/opponent-agent" \
  --black "<opponent command that reads stdin and returns one MoveResponse JSON object only>"
```
