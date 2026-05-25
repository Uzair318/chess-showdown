# Sequence Diagrams

## First-Time Setup

```mermaid
sequenceDiagram
  participant P as "Player"
  participant R as "Cloned Repo"
  participant L as "Lichess"
  participant H as "Local Harness"
  participant A as "agents/my-agent"

  P->>R: Clone repo
  P->>R: npm install
  P->>L: Create fresh Lichess account
  P->>L: Create API token
  P->>H: npm run setup:lichess
  H->>L: Verify token
  H->>L: Upgrade account to bot
  L-->>H: Bot account ready
  P->>A: Edit AGENTS.md and strategy.md
  P->>H: npm run doctor
  H->>L: Check bot API access
  H->>A: Check configured agent command
  H-->>P: Setup valid
```

## Challenge A Friend

```mermaid
sequenceDiagram
  participant U as "Your Terminal"
  participant H1 as "Your Harness"
  participant L as "Lichess"
  participant H2 as "Friend Harness"
  participant A2 as "Friend Agent"

  U->>H1: npm run challenge -- --opponent friendBot --clock 300+3
  H1->>L: Create bot challenge
  L->>H2: Emit challenge event
  H2->>H2: Check challenger allowlist
  H2->>L: Accept challenge
  L-->>H1: Game started
  L-->>H2: Game started
  H1->>L: Open game stream
  H2->>L: Open game stream
  L->>H2: Send game state
  H2->>A2: Ask for move when it is friend's turn
```

## Agent-Harness Interaction

```mermaid
sequenceDiagram
  participant L as "Lichess"
  participant H as "Harness"
  participant V as "chess.js Validator"
  participant A as "Player Agent"
  participant Log as "Local Logs"

  L->>H: Send latest game state
  H->>V: Build board from moves
  V-->>H: FEN, PGN, legal moves
  H->>A: Send MoveRequest JSON on stdin
  A-->>H: Return MoveResponse JSON on stdout
  H->>V: Validate selected move

  alt Move is legal
    H->>L: Submit UCI move
    H->>Log: Save request, response, move
  else Move is invalid
    H->>Log: Save validation error
    H->>A: Retry with same MoveRequest
  end
```

## Local Self-Play

```mermaid
sequenceDiagram
  participant W as "White Agent"
  participant H as "Local Harness"
  participant V as "chess.js Validator"
  participant B as "Black Agent"
  participant Log as "Local Logs"

  H->>V: Create starting board
  H->>W: Send white MoveRequest JSON
  W-->>H: Return white MoveResponse JSON
  H->>V: Validate and apply move
  H->>B: Send black MoveRequest JSON
  B-->>H: Return black MoveResponse JSON
  H->>V: Validate and apply move
  H->>Log: Save local match moves and result
```
