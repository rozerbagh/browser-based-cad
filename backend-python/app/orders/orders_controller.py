"""Same job as orders.controller.ts."""

from fastapi import APIRouter

from app.camel_model import CamelModel
from app.orders.orders_service import Order, OrdersService, Ticket


class ShopData(CamelModel):
    orders: list[Order]
    tickets: list[Ticket]


def create_orders_router(orders: OrdersService) -> APIRouter:
    router = APIRouter(prefix="/api/data")  # NestJS: @Controller("api/data")

    @router.get("")  # NestJS: @Get()
    async def all_data() -> ShopData:
        return ShopData(orders=orders.list_orders(), tickets=orders.list_tickets())

    return router
