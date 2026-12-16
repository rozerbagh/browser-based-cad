"""Same job as orders.service.ts."""

from typing import Literal

from app.camel_model import CamelModel

# TypeScript: type OrderStatus = "packing" | "shipped" | ...
OrderStatus = Literal["packing", "shipped", "delivered", "cancelled"]


class Order(CamelModel):
    id: str
    customer: str
    item: str
    status: OrderStatus
    eta: str


class Ticket(CamelModel):
    id: str
    order_id: str
    issue: str


class OrdersService:
    """In-memory data, reset on restart. Swap this class for SQLAlchemy or SQLModel."""

    # __init__ is the constructor, and self is "this"
    def __init__(self) -> None:
        self._orders = [
            Order(
                id="A100",
                customer="Asha",
                item="Mechanical keyboard",
                status="shipped",
                eta="2026-12-19",
            ),
            Order(
                id="A101", customer="Vikram", item="USB-C dock", status="packing", eta="2026-12-22"
            ),
            Order(
                id="A102",
                customer="Meera",
                item="27-inch monitor",
                status="delivered",
                eta="2026-12-12",
            ),
            Order(
                id="A103",
                customer="Asha",
                item="Laptop stand",
                status="cancelled",
                eta="2026-12-20",
            ),
        ]
        self._tickets: list[Ticket] = []

    def list_orders(self, status: OrderStatus | None = None) -> list[Order]:
        if status is None:
            return self._orders
        # A list comprehension. TypeScript: orders.filter((order) => order.status === status)
        return [order for order in self._orders if order.status == status]

    def find(self, order_id: str) -> Order | None:
        wanted = order_id.strip().upper()
        # TypeScript: orders.find((order) => order.id === wanted)
        return next((order for order in self._orders if order.id == wanted), None)

    def list_tickets(self) -> list[Ticket]:
        return self._tickets

    def create_ticket(self, order_id: str, issue: str) -> Ticket:
        ticket = Ticket(id=f"T{len(self._tickets) + 1}", order_id=order_id, issue=issue)
        self._tickets.append(ticket)
        return ticket
