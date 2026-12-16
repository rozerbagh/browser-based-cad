import { All, Controller, Req, Res, UseGuards } from "@nestjs/common";
import { toNodeHandler } from "@modelcontextprotocol/node";
import { createMcpHandler } from "@modelcontextprotocol/server";
import type { Request, Response } from "express";
import { McpAuthGuard } from "./mcp-auth.guard.js";
import { McpToolsService } from "./mcp-tools.service.js";

@Controller("mcp")
@UseGuards(McpAuthGuard)
export class McpController {
  private readonly handle: ReturnType<typeof toNodeHandler>;

  constructor(tools: McpToolsService) {
    this.handle = toNodeHandler(createMcpHandler(() => tools.createServer()));
  }

  @All()
  async serve(@Req() req: Request, @Res() res: Response) {
    // Nest has already read the request stream, so pass the parsed body along
    await this.handle(req, res, req.body);
  }
}
