import { Controller, Get } from "@nestjs/common";
import { OrdersService } from "./orders.service.js";

/** Lets the React side panel show the same data the MCP tools use. */
@Controller("api/data")
export class OrdersController {
  constructor(private readonly orders: OrdersService) {}

  @Get()
  all() {
    return { orders: this.orders.list(), tickets: this.orders.listTickets() };
  }
}
