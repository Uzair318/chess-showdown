import { readFileSync } from "node:fs";

const input = readFileSync(0, "utf8");
const request = JSON.parse(input) as { legalMoves?: string[] };

console.error(JSON.stringify(request, null, 2));
console.log(JSON.stringify({ move: request.legalMoves?.[0] ?? undefined, resign: !request.legalMoves?.length }));
