# Main Flow: Lichess Bot Game

This is the critical path for the project.

## Functional Requirements

- A player can receive a challenge from an allowlisted friend.
- A player can challenge a friend from the CLI.
- The harness opens the official Lichess bot game stream.
- The harness converts game state into a `MoveRequest`.
- The local agent returns a `MoveResponse`.
- The harness submits only legal UCI moves.
- Invalid, timed-out, or malformed agent responses are retried, then handled by the configured failure policy.
- The harness logs enough detail to debug the game after it ends.

## Existing Behavior At Risk

This is a new project, so there is no existing production behavior yet.

The important risks are:

- Accepting challenges from non-allowlisted users.
- Submitting illegal moves.
- Letting non-JSON agent output pass as valid.
- Hanging forever when an agent command stalls.
- Running against a normal Lichess account instead of a bot account.

## Validation

Automated:

- `tests/challenge-filtering.test.ts`
- `tests/legal-move-validation.test.ts`
- `tests/agent-contract.test.ts`
- `tests/mocked-lichess-game.test.ts`

Commands:

```bash
npm test
npm run typecheck
npm run lint
npm run test:agent -- --position startpos
```

Manual end-to-end:

```bash
npm run doctor
npm run play
npm run challenge -- --opponent <friend-bot> --clock 300+3
```

## Developer Flow Without Multiple Accounts

Use local self-play for repeatable testing:

```bash
npm run local:match -- --max-plies 20
```

This uses the same agent JSON contract as Lichess games, but it does not call Lichess. It is the preferred way to test multiple local agents owned by one developer.
