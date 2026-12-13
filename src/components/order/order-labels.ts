import type { PaymentMethod } from "@/lib/order-api";

/** Indonesian labels for the order enums shown in the Admin Console. */
export const ORDER_STATUS: Record<string, string> = {
  PENDING: "Menunggu",
  COMPLETED: "Selesai",
};

export const ORDER_SOURCE: Record<string, string> = {
  DRIVER: "Driver",
  CUSTOMER: "Pelanggan",
};

export const PAYMENT_METHOD: Record<PaymentMethod, string> = {
  CASH: "Tunai",
  QRIS: "QRIS",
};
