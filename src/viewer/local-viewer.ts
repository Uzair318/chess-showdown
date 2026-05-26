import { readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { Chess } from "chess.js";
import { applyUciMove } from "../chess/legal-moves.js";

export type LocalViewerFrame = {
  ply: number;
  move: string | null;
  fen: string;
  pgn: string;
};

export type LocalViewerGame = {
  gameId: string;
  result: string;
  reason: string;
  moves: string[];
  frames: LocalViewerFrame[];
};

type FinishedEntry = {
  type?: string;
  gameId?: string;
  result?: string;
  reason?: string;
  moves?: string[];
};

export function loadLocalViewerGame(logPath: string): LocalViewerGame {
  const entries = readFileSync(logPath, "utf8")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => JSON.parse(line) as FinishedEntry);

  const finished = findLastFinishedEntry(entries);
  if (!finished?.moves) {
    throw new Error(`No local_match.finished entry with moves found in ${logPath}`);
  }

  return {
    gameId: finished.gameId ?? "local-match",
    result: finished.result ?? "unknown",
    reason: finished.reason ?? "unknown",
    moves: finished.moves,
    frames: buildFrames(finished.moves)
  };
}

function findLastFinishedEntry(entries: FinishedEntry[]): FinishedEntry | undefined {
  for (let index = entries.length - 1; index >= 0; index -= 1) {
    const entry = entries[index];
    if (entry?.type === "local_match.finished") {
      return entry;
    }
  }

  return undefined;
}

export function writeLocalViewer(input: { logPath: string; outputPath?: string; live?: boolean }): string {
  if (input.live) {
    const gameId = basename(input.logPath).replace(/\.jsonl$/i, "");
    const outputPath = input.outputPath ?? join(dirname(input.logPath), `${gameId}.live.html`);
    writeFileSync(outputPath, buildLiveLocalViewerHtml({ gameId, logFileName: basename(input.logPath) }));
    return outputPath;
  }

  const game = loadLocalViewerGame(input.logPath);
  const outputPath = input.outputPath ?? join(dirname(input.logPath), `${game.gameId}.html`);
  writeFileSync(outputPath, buildLocalViewerHtml(game));
  return outputPath;
}

export function buildFrames(moves: string[]): LocalViewerFrame[] {
  const chess = new Chess();
  const frames: LocalViewerFrame[] = [
    {
      ply: 0,
      move: null,
      fen: chess.fen(),
      pgn: chess.pgn()
    }
  ];

  moves.forEach((move, index) => {
    applyUciMove(chess, move);
    frames.push({
      ply: index + 1,
      move,
      fen: chess.fen(),
      pgn: chess.pgn()
    });
  });

  return frames;
}

export function buildLocalViewerHtml(game: LocalViewerGame): string {
  const payload = JSON.stringify(game).replace(/</g, "\\u003c");

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(game.gameId)} replay</title>
  <style>
    :root {
      color-scheme: light dark;
      font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      background: #111827;
      color: #f9fafb;
    }
    body {
      margin: 0;
      min-height: 100vh;
      display: grid;
      grid-template-columns: minmax(320px, 680px) minmax(280px, 420px);
      gap: 24px;
      padding: 32px;
      box-sizing: border-box;
    }
    main, aside {
      min-width: 0;
    }
    h1 {
      font-size: 24px;
      line-height: 1.2;
      margin: 0 0 8px;
    }
    .meta {
      color: #cbd5e1;
      margin-bottom: 20px;
    }
    .board {
      width: min(100%, 680px);
      aspect-ratio: 1;
      display: grid;
      grid-template-columns: repeat(8, 1fr);
      border: 2px solid #020617;
      box-shadow: 0 20px 50px rgb(0 0 0 / 35%);
    }
    .square {
      display: grid;
      place-items: center;
      font-size: clamp(26px, 7vw, 58px);
      line-height: 1;
      user-select: none;
      position: relative;
    }
    .light {
      background: #f0d9b5;
      color: #111827;
    }
    .dark {
      background: #b58863;
      color: #111827;
    }
    .coord {
      position: absolute;
      left: 5px;
      bottom: 3px;
      font-size: 11px;
      color: rgb(17 24 39 / 70%);
    }
    .controls {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin: 18px 0;
    }
    button {
      border: 1px solid #475569;
      background: #1f2937;
      color: #f9fafb;
      padding: 9px 12px;
      border-radius: 6px;
      cursor: pointer;
      font-size: 14px;
    }
    button:hover {
      background: #334155;
    }
    .panel {
      background: #1f2937;
      border: 1px solid #334155;
      border-radius: 8px;
      padding: 16px;
    }
    .move-list {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      margin-top: 12px;
    }
    .move {
      border: 1px solid #475569;
      border-radius: 5px;
      padding: 5px 7px;
      background: #111827;
      color: #e5e7eb;
      cursor: pointer;
    }
    .move.active {
      border-color: #38bdf8;
      background: #075985;
      color: white;
    }
    pre {
      white-space: pre-wrap;
      overflow-wrap: anywhere;
      color: #e5e7eb;
      font-size: 13px;
    }
    @media (max-width: 900px) {
      body {
        grid-template-columns: 1fr;
        padding: 16px;
      }
    }
  </style>
</head>
<body>
  <main>
    <h1>${escapeHtml(game.gameId)}</h1>
    <div class="meta" id="meta"></div>
    <div class="board" id="board" aria-label="Chess board"></div>
    <div class="controls">
      <button id="first">|&lt;</button>
      <button id="prev">&lt;</button>
      <button id="play">Play</button>
      <button id="next">&gt;</button>
      <button id="last">&gt;|</button>
    </div>
  </main>
  <aside class="panel">
    <h2>Moves</h2>
    <div class="move-list" id="moves"></div>
    <h2>PGN</h2>
    <pre id="pgn"></pre>
    <h2>FEN</h2>
    <pre id="fen"></pre>
  </aside>
  <script>
    const game = ${payload};
    const pieces = {
      p: "♟", r: "♜", n: "♞", b: "♝", q: "♛", k: "♚",
      P: "♙", R: "♖", N: "♘", B: "♗", Q: "♕", K: "♔"
    };
    let index = 0;
    let timer = null;

    function boardFromFen(fen) {
      const rows = fen.split(" ")[0].split("/");
      const squares = [];
      for (const row of rows) {
        for (const char of row) {
          if (/\\d/.test(char)) {
            for (let i = 0; i < Number(char); i += 1) squares.push("");
          } else {
            squares.push(char);
          }
        }
      }
      return squares;
    }

    function render() {
      const frame = game.frames[index];
      document.getElementById("meta").textContent =
        "Ply " + frame.ply + " / " + (game.frames.length - 1) + " · " + game.result + " · " + game.reason;
      document.getElementById("pgn").textContent = frame.pgn || "(start position)";
      document.getElementById("fen").textContent = frame.fen;

      const board = document.getElementById("board");
      board.innerHTML = "";
      const squares = boardFromFen(frame.fen);
      squares.forEach((piece, squareIndex) => {
        const row = Math.floor(squareIndex / 8);
        const col = squareIndex % 8;
        const square = document.createElement("div");
        square.className = "square " + ((row + col) % 2 === 0 ? "light" : "dark");
        square.textContent = pieces[piece] || "";
        const coord = document.createElement("span");
        coord.className = "coord";
        coord.textContent = String.fromCharCode(97 + col) + (8 - row);
        square.appendChild(coord);
        board.appendChild(square);
      });

      document.querySelectorAll(".move").forEach((el) => {
        el.classList.toggle("active", Number(el.dataset.index) === index);
      });
    }

    function setIndex(next) {
      index = Math.max(0, Math.min(game.frames.length - 1, next));
      render();
    }

    function togglePlay() {
      if (timer) {
        clearInterval(timer);
        timer = null;
        document.getElementById("play").textContent = "Play";
        return;
      }
      document.getElementById("play").textContent = "Pause";
      timer = setInterval(() => {
        if (index >= game.frames.length - 1) {
          togglePlay();
          return;
        }
        setIndex(index + 1);
      }, 900);
    }

    const moveList = document.getElementById("moves");
    game.frames.forEach((frame, frameIndex) => {
      if (frameIndex === 0) return;
      const button = document.createElement("button");
      button.className = "move";
      button.dataset.index = String(frameIndex);
      button.textContent = frameIndex + ". " + frame.move;
      button.addEventListener("click", () => setIndex(frameIndex));
      moveList.appendChild(button);
    });

    document.getElementById("first").addEventListener("click", () => setIndex(0));
    document.getElementById("prev").addEventListener("click", () => setIndex(index - 1));
    document.getElementById("play").addEventListener("click", togglePlay);
    document.getElementById("next").addEventListener("click", () => setIndex(index + 1));
    document.getElementById("last").addEventListener("click", () => setIndex(game.frames.length - 1));
    render();
  </script>
</body>
</html>`;
}

export function buildLiveLocalViewerHtml(input: { gameId: string; logFileName: string; pollMs?: number }): string {
  const gameId = JSON.stringify(input.gameId).replace(/</g, "\\u003c");
  const logFileName = JSON.stringify(input.logFileName).replace(/</g, "\\u003c");
  const pollMs = input.pollMs ?? 1000;

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(input.gameId)} live replay</title>
  <style>
    :root {
      color-scheme: light dark;
      font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      background: #111827;
      color: #f9fafb;
    }
    body {
      margin: 0;
      min-height: 100vh;
      display: grid;
      grid-template-columns: minmax(320px, 680px) minmax(280px, 420px);
      gap: 24px;
      padding: 32px;
      box-sizing: border-box;
    }
    main, aside {
      min-width: 0;
    }
    h1 {
      font-size: 24px;
      line-height: 1.2;
      margin: 0 0 8px;
    }
    .meta {
      color: #cbd5e1;
      margin-bottom: 20px;
    }
    .board {
      width: min(100%, 680px);
      aspect-ratio: 1;
      display: grid;
      grid-template-columns: repeat(8, 1fr);
      border: 2px solid #020617;
      box-shadow: 0 20px 50px rgb(0 0 0 / 35%);
    }
    .square {
      display: grid;
      place-items: center;
      font-size: clamp(26px, 7vw, 58px);
      line-height: 1;
      user-select: none;
      position: relative;
    }
    .light {
      background: #f0d9b5;
      color: #111827;
    }
    .dark {
      background: #b58863;
      color: #111827;
    }
    .coord {
      position: absolute;
      left: 5px;
      bottom: 3px;
      font-size: 11px;
      color: rgb(17 24 39 / 70%);
    }
    .controls {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin: 18px 0;
      align-items: center;
    }
    button {
      border: 1px solid #475569;
      background: #1f2937;
      color: #f9fafb;
      padding: 9px 12px;
      border-radius: 6px;
      cursor: pointer;
      font-size: 14px;
    }
    button:hover {
      background: #334155;
    }
    label {
      color: #cbd5e1;
      font-size: 14px;
    }
    .panel {
      background: #1f2937;
      border: 1px solid #334155;
      border-radius: 8px;
      padding: 16px;
    }
    .move-list {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      margin-top: 12px;
    }
    .move {
      border: 1px solid #475569;
      border-radius: 5px;
      padding: 5px 7px;
      background: #111827;
      color: #e5e7eb;
      cursor: pointer;
    }
    .move.active {
      border-color: #38bdf8;
      background: #075985;
      color: white;
    }
    pre {
      white-space: pre-wrap;
      overflow-wrap: anywhere;
      color: #e5e7eb;
      font-size: 13px;
    }
    @media (max-width: 900px) {
      body {
        grid-template-columns: 1fr;
        padding: 16px;
      }
    }
  </style>
</head>
<body>
  <main>
    <h1 id="title"></h1>
    <div class="meta" id="meta"></div>
    <div class="board" id="board" aria-label="Chess board"></div>
    <div class="controls">
      <button id="first">|&lt;</button>
      <button id="prev">&lt;</button>
      <button id="next">&gt;</button>
      <button id="last">&gt;|</button>
      <label><input id="follow" type="checkbox" checked> Follow live</label>
    </div>
  </main>
  <aside class="panel">
    <h2>Moves</h2>
    <div class="move-list" id="moves"></div>
    <h2>PGN</h2>
    <pre id="pgn"></pre>
    <h2>FEN</h2>
    <pre id="fen"></pre>
  </aside>
  <script>
    const fallbackGameId = ${gameId};
    const logFileName = ${logFileName};
    const pollMs = ${pollMs};
    const pieces = {
      p: "♟", r: "♜", n: "♞", b: "♝", q: "♛", k: "♚",
      P: "♙", R: "♖", N: "♘", B: "♗", Q: "♕", K: "♔"
    };
    const startFen = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
    let game = {
      gameId: fallbackGameId,
      result: "running",
      reason: "waiting_for_moves",
      frames: [{ ply: 0, move: null, fen: startFen, pgn: "" }]
    };
    let index = 0;

    function boardFromFen(fen) {
      const rows = fen.split(" ")[0].split("/");
      const squares = [];
      for (const row of rows) {
        for (const char of row) {
          if (/\\d/.test(char)) {
            for (let i = 0; i < Number(char); i += 1) squares.push("");
          } else {
            squares.push(char);
          }
        }
      }
      return squares;
    }

    function readEntries(text) {
      return text
        .split(/\\r?\\n/)
        .map((line) => line.trim())
        .filter(Boolean)
        .map((line) => {
          try {
            return JSON.parse(line);
          } catch {
            return null;
          }
        })
        .filter(Boolean);
    }

    function gameFromEntries(entries) {
      const started = entries.find((entry) => entry.type === "local_match.started");
      const finished = entries.findLast((entry) => entry.type === "local_match.finished");
      const frames = [];

      for (const entry of entries) {
        if (entry.type !== "local_match.agent_request" || !entry.request?.fen) continue;
        const lastFrame = frames.at(-1);
        if (lastFrame?.fen === entry.request.fen) continue;
        frames.push({
          ply: frames.length,
          move: entry.request.lastMove ?? null,
          fen: entry.request.fen,
          pgn: entry.request.pgn ?? ""
        });
      }

      if (finished?.finalFen && frames.at(-1)?.fen !== finished.finalFen) {
        const finalMove = Array.isArray(finished.moves) ? finished.moves.at(-1) ?? null : null;
        frames.push({
          ply: frames.length,
          move: finalMove,
          fen: finished.finalFen,
          pgn: finished.pgn ?? ""
        });
      }

      return {
        gameId: started?.gameId ?? finished?.gameId ?? fallbackGameId,
        result: finished?.result ?? "running",
        reason: finished?.reason ?? "waiting_for_agent",
        frames: frames.length ? frames : game.frames
      };
    }

    async function poll() {
      try {
        const response = await fetch(logFileName + "?t=" + Date.now());
        if (!response.ok) {
          render();
          return;
        }
        const nextGame = gameFromEntries(readEntries(await response.text()));
        const wasAtEnd = index >= game.frames.length - 1;
        game = nextGame;
        if (document.getElementById("follow").checked || wasAtEnd) {
          index = game.frames.length - 1;
        } else {
          index = Math.min(index, game.frames.length - 1);
        }
        render();
      } catch {
        render();
      }
    }

    function render() {
      const frame = game.frames[index] ?? game.frames[0];
      document.getElementById("title").textContent = game.gameId;
      document.getElementById("meta").textContent =
        "Ply " + frame.ply + " / " + (game.frames.length - 1) + " · " + game.result + " · " + game.reason;
      document.getElementById("pgn").textContent = frame.pgn || "(start position)";
      document.getElementById("fen").textContent = frame.fen;

      const board = document.getElementById("board");
      board.innerHTML = "";
      const squares = boardFromFen(frame.fen);
      squares.forEach((piece, squareIndex) => {
        const row = Math.floor(squareIndex / 8);
        const col = squareIndex % 8;
        const square = document.createElement("div");
        square.className = "square " + ((row + col) % 2 === 0 ? "light" : "dark");
        square.textContent = pieces[piece] || "";
        const coord = document.createElement("span");
        coord.className = "coord";
        coord.textContent = String.fromCharCode(97 + col) + (8 - row);
        square.appendChild(coord);
        board.appendChild(square);
      });

      const moveList = document.getElementById("moves");
      moveList.innerHTML = "";
      game.frames.forEach((moveFrame, frameIndex) => {
        if (frameIndex === 0 || !moveFrame.move) return;
        const button = document.createElement("button");
        button.className = "move" + (frameIndex === index ? " active" : "");
        button.textContent = frameIndex + ". " + moveFrame.move;
        button.addEventListener("click", () => {
          document.getElementById("follow").checked = false;
          index = frameIndex;
          render();
        });
        moveList.appendChild(button);
      });
    }

    function setIndex(next) {
      document.getElementById("follow").checked = false;
      index = Math.max(0, Math.min(game.frames.length - 1, next));
      render();
    }

    document.getElementById("first").addEventListener("click", () => setIndex(0));
    document.getElementById("prev").addEventListener("click", () => setIndex(index - 1));
    document.getElementById("next").addEventListener("click", () => setIndex(index + 1));
    document.getElementById("last").addEventListener("click", () => {
      document.getElementById("follow").checked = true;
      index = game.frames.length - 1;
      render();
    });
    render();
    poll();
    setInterval(poll, pollMs);
  </script>
</body>
</html>`;
}

function escapeHtml(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
