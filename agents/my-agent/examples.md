# Examples

Input:

```json
{
  "schemaVersion": 1,
  "gameId": "abc123",
  "side": "white",
  "fen": "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
  "pgn": "",
  "legalMoves": ["e2e4", "d2d4", "g1f3"],
  "clock": {
    "whiteMs": 300000,
    "blackMs": 300000
  },
  "lastMove": null,
  "moveNumber": 1
}
```

Output:

```json
{
  "move": "e2e4",
  "resign": false,
  "offerDraw": false,
  "commentary": "I want center control."
}
```
