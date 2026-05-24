import { readFileSync } from "node:fs";

type MoveRequest = {
  legalMoves: string[];
};

const input = readFileSync(0, "utf8");
const request = JSON.parse(input) as MoveRequest;
const index = Math.floor(Math.random() * request.legalMoves.length);
const move = request.legalMoves[index];

console.log(JSON.stringify(move ? { move } : { resign: true }));
