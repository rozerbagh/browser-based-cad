import * as z from "zod";

export const chatRequestSchema = z.object({
  messages: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().trim().min(1).max(8000),
      }),
    )
    .min(1)
    .max(40)
    .refine((list) => list[0]?.role === "user" && list.at(-1)?.role === "user", {
      message: "The first and last messages must be from the user",
    }),
});

export type ChatRequest = z.infer<typeof chatRequestSchema>;

/** Sent to the browser one by one. Keep in sync with frontend/src/api.ts. */
export type ChatEvent =
  | { type: "text"; text: string }
  | { type: "tool_call"; id: string; name: string; input: unknown }
  | { type: "tool_result"; id: string; output: string; isError: boolean }
  | { type: "error"; message: string }
  | { type: "done" };
