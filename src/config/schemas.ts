import { z } from "zod";

export const AgentConfigSchema = z.object({
  cwd: z.string().default("."),
  command: z.string().min(1),
  timeoutMs: z.number().int().positive().default(30000),
  retryLimit: z.number().int().nonnegative().default(1)
});

export const ChallengeConfigSchema = z.object({
  clockLimitSeconds: z.number().int().positive().default(300),
  clockIncrementSeconds: z.number().int().nonnegative().default(3),
  rated: z.boolean().default(false),
  variant: z.literal("standard").default("standard"),
  color: z.enum(["white", "black", "random"]).default("random")
});

export const AppConfigSchema = z.object({
  acceptChallengesFrom: z.array(z.string()).default([]),
  defaultChallenge: ChallengeConfigSchema.default({}),
  agent: AgentConfigSchema,
  failurePolicy: z.enum(["resign", "abort"]).default("resign"),
  logging: z
    .object({
      directory: z.string().default("logs")
    })
    .default({}),
  fairPlay: z
    .object({
      engineUse: z.enum(["forbidden", "allowed"]).default("forbidden"),
      openingBooks: z.enum(["forbidden", "allowed"]).default("forbidden"),
      tablebases: z.enum(["forbidden", "allowed"]).default("forbidden")
    })
    .default({})
});

export type AppConfig = z.infer<typeof AppConfigSchema>;
