import { MoveResponseSchema, type MoveResponse } from "./schemas.js";

export type ParseMoveResponseResult =
  | {
      ok: true;
      response: MoveResponse;
    }
  | {
      ok: false;
      reason: "invalid-json" | "invalid-shape";
      message: string;
    };

export function parseMoveResponse(raw: string): ParseMoveResponseResult {
  const trimmed = raw.trim();

  if (!trimmed.startsWith("{") || !trimmed.endsWith("}")) {
    return {
      ok: false,
      reason: "invalid-json",
      message: "Agent output must be a single JSON object with no extra prose"
    };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch (error) {
    return {
      ok: false,
      reason: "invalid-json",
      message: error instanceof Error ? error.message : "Invalid JSON"
    };
  }

  const result = MoveResponseSchema.safeParse(parsed);
  if (!result.success) {
    return {
      ok: false,
      reason: "invalid-shape",
      message: result.error.issues.map((issue) => issue.message).join("; ")
    };
  }

  return {
    ok: true,
    response: result.data
  };
}
