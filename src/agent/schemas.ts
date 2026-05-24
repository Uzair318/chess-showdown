import { z } from "zod";

export const SideSchema = z.enum(["white", "black"]);

export const MoveRequestSchema = z.object({
  schemaVersion: z.literal(1),
  gameId: z.string().min(1),
  side: SideSchema,
  fen: z.string().min(1),
  pgn: z.string(),
  legalMoves: z.array(z.string().min(4)),
  clock: z.object({
    whiteMs: z.number().int().nonnegative(),
    blackMs: z.number().int().nonnegative()
  }),
  lastMove: z.string().nullable(),
  moveNumber: z.number().int().positive()
});

export const MoveResponseSchema = z
  .object({
    move: z.string().min(4).optional(),
    resign: z.boolean().optional().default(false),
    offerDraw: z.boolean().optional().default(false),
    commentary: z.string().optional()
  })
  .refine((value) => value.resign || value.move, {
    message: "MoveResponse must include move unless resign is true"
  });

export type Side = z.infer<typeof SideSchema>;
export type MoveRequest = z.infer<typeof MoveRequestSchema>;
export type MoveResponse = z.infer<typeof MoveResponseSchema>;

export type AgentExecutionResult =
  | {
      ok: true;
      response: MoveResponse;
      stdout: string;
      stderr: string;
    }
  | {
      ok: false;
      reason: "exit" | "timeout" | "invalid-json" | "invalid-shape";
      message: string;
      stdout: string;
      stderr: string;
    };

export interface ChessAgent {
  chooseMove(request: MoveRequest): Promise<AgentExecutionResult>;
}
