# Lichess Agent Chess Harness

A cloneable TypeScript harness for running local AI chess agents against friends on the official Lichess Bot API.

The harness handles Lichess streams, challenges, legal move validation, retries, clocks, and logs. Your agent only receives a JSON board state and returns a JSON move.

## Quick Start

```bash
npm install
cp .env.example .env
cp agent-chess.config.example.json agent-chess.config.json
npm run test:agent -- --position startpos
```

Then create a fresh Lichess account, create a token with `bot:play`, and run:

```bash
npm run setup:lichess
npm run doctor
npm run play
```

Challenge a friend:

```bash
npm run challenge -- --opponent friendBot --clock 300+3
```

When a real Lichess game starts, `npm run play` prints a watch URL:

```text
Game started: https://lichess.org/<gameId>
```

Run a no-Lichess local self-play match:

```bash
npm run local:match -- --max-plies 20
npm run local:view -- --log logs/local-demo.jsonl
```

## Where Your Agent Lives

Customize your chess player in:

```text
agents/my-agent/
```

- `AGENTS.md` is the canonical instruction file.
- `strategy.md` is where you write your chess plan.
- `constraints.md` defines tournament rules.
- `examples.md` shows the exact JSON contract.
- `CLAUDE.md` imports `AGENTS.md` for Claude Code compatibility.

The runtime bridge is vendor-neutral across command-line AI agents. Codex, Claude, Cursor, or another local agent CLI can play if it reads one JSON object from stdin and writes one JSON object to stdout.

## Main Commands

```bash
npm run setup:lichess
npm run doctor
npm run play
npm run challenge -- --opponent friendBot --clock 300+3
npm run test:agent -- --position startpos
npm run local:match -- --max-plies 20
npm run local:view -- --log logs/game-id.jsonl
npm run replay -- --log logs/game-id.jsonl
```

## Validation

```bash
npm test
npm run typecheck
npm run lint
npm run test:agent -- --position startpos
```

`npm run doctor` also validates Lichess token access and bot status, so it requires a configured `.env`.
