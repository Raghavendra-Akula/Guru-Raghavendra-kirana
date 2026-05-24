import type { OrderStatus } from "@/types/domain";

export const orderStatusLabels: Record<OrderStatus, string> = {
  PLACED: "Placed",
  CONFIRMED: "Confirmed",
  PACKING: "Packing",
  READY_FOR_PICKUP: "Ready for pickup",
  ASSIGNED: "Assigned",
  OUT_FOR_DELIVERY: "Out for delivery",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled"
};

export const orderStatusFlow: OrderStatus[] = [
  "PLACED",
  "CONFIRMED",
  "PACKING",
  "READY_FOR_PICKUP",
  "ASSIGNED",
  "OUT_FOR_DELIVERY",
  "DELIVERED"
];

export function statusIndex(status: OrderStatus) {
  if (status === "CANCELLED") return -1;
  return orderStatusFlow.indexOf(status);
}
