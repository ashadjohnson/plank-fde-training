import { z } from "zod";

export const echoMessageRequest = z.object({
  message: z.string().trim().min(1).max(1000),
});
export type EchoMessageRequest = z.infer<typeof echoMessageRequest>;

export const echoMessageResponse = z.object({
  message: z.string(),
});
export type EchoMessageResponse = z.infer<typeof echoMessageResponse>;
