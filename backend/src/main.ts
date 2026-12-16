import "reflect-metadata";
import { Logger } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { AppConfig } from "./app-config.js";
import { AppModule } from "./app.module.js";

const app = await NestFactory.create(AppModule);
const config = app.get(AppConfig);

await app.listen(config.port, config.host);

const log = new Logger("Bootstrap");
log.log(`API and MCP server on http://localhost:${config.port}`);
log.log(config.anthropicApiKey ? `Using ${config.model}` : "No ANTHROPIC_API_KEY: demo mode");
