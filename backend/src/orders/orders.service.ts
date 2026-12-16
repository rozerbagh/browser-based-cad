import { Injectable } from "@nestjs/common";

export const ORDER_STATUSES = ["packing", "shipped", "delivered", "cancelled"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export interface Order {
  id: string;
  customer: string;
  item: string;
  status: OrderStatus;
  eta: string;
}

export interface Ticket {
  id: string;
  orderId: string;
  issue: string;
}

/** In-memory data, reset on restart. Swap this class for Prisma or TypeORM. */
@Injectable()
export class OrdersService {
  private readonly orders: Order[] = [
    { id: "A100", customer: "Asha", item: "Mechanical keyboard", status: "shipped", eta: "2026-12-19" },
    { id: "A101", customer: "Vikram", item: "USB-C dock", status: "packing", eta: "2026-12-22" },
    { id: "A102", customer: "Meera", item: "27-inch monitor", status: "delivered", eta: "2026-12-12" },
    { id: "A103", customer: "Asha", item: "Laptop stand", status: "cancelled", eta: "2026-12-20" },
  ];
  private readonly tickets: Ticket[] = [];

  list(status?: OrderStatus): Order[] {
    return status ? this.orders.filter((order) => order.status === status) : this.orders;
  }

  find(id: string): Order | undefined {
    return this.orders.find((order) => order.id === id.trim().toUpperCase());
  }

  listTickets(): Ticket[] {
    return this.tickets;
  }

  createTicket(orderId: string, issue: string): Ticket {
    const ticket = { id: `T${this.tickets.length + 1}`, orderId, issue };
    this.tickets.push(ticket);
    return ticket;
  }
}
