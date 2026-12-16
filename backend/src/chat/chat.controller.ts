import { BadRequestException, Body, Controller, Get, Post, Res } from "@nestjs/common";
import type { Response } from "express";
import { ChatService } from "./chat.service.js";
import { chatRequestSchema } from "./chat.types.js";

@Controller("api")
export class ChatController {
  constructor(private readonly chat: ChatService) {}

  @Get("status")
  status() {
    return this.chat.status();
  }

  /** Streams server-sent events. Uses POST because the body holds the history. */
  @Post("chat")
  async send(@Body() body: unknown, @Res() res: Response) {
    const parsed = chatRequestSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.issues.map((issue) => issue.message));
    }

    // Stop the model if the user closes the page or presses Stop
    const abort = new AbortController();
    res.on("close", () => abort.abort());

    res.writeHead(200, {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      "X-Accel-Buffering": "no",
    });
    for await (const event of this.chat.chat(parsed.data, abort.signal)) {
      if (abort.signal.aborted) break;
      res.write(`data: ${JSON.stringify(event)}\n\n`);
    }
    res.end();
  }
}
