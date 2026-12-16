import { createHash, timingSafeEqual } from "node:crypto";
import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import type { Request } from "express";
import { AppConfig } from "../app-config.js";

const hash = (value: string) => createHash("sha256").update(value).digest();

/** One shared token. Replace with OAuth when each user has their own data. */
@Injectable()
export class McpAuthGuard implements CanActivate {
  constructor(private readonly config: AppConfig) {}

  canActivate(context: ExecutionContext): boolean {
    const header = context.switchToHttp().getRequest<Request>().headers.authorization ?? "";
    if (!timingSafeEqual(hash(header), hash(`Bearer ${this.config.mcpToken}`))) {
      throw new UnauthorizedException();
    }
    return true;
  }
}
