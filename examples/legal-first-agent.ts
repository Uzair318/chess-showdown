import { readFileSync } from "node:fs";

type MoveRequest = {
  legalMoves: string[];
};

const input = readFileSync(0, "utf8");
const request = JSON.parse(input) as MoveRequest;

const preferredMoves = [
  "e2e4",
  "d2d4",
  "c2c4",
  "g1f3",
  "e7e5",
  "c7c5",
  "d7d5",
  "g8f6",
  "b1c3",
  "b8c6"
];

const move = preferredMoves.find((candidate) => request.legalMoves.includes(candidate)) ?? request.legalMoves[0];

if (!move) {
  console.log(JSON.stringify({ resign: true, commentary: "No legal move was available." }));
} else {
  console.log(JSON.stringify({ move, resign: false, offerDraw: false }));
}
