import type { OrderStatus } from "@prisma/client";
import { ORDER_STATUS_COPY } from "@/lib/constants";

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return <span className="status-pill">{ORDER_STATUS_COPY[status]}</span>;
}
