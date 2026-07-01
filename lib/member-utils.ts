import type { Address, Country, Order, User } from "@prisma/client";
import { countryLabel } from "@/lib/format";

export const PASSWORD_ADMIN_COPY = "Stored securely";

export function memberEmail(member: Pick<User, "email" | "archivedEmail">) {
  return member.archivedEmail || member.email;
}

export function memberAddressText(addresses: Pick<Address, "addressLine1" | "addressLine2" | "city" | "state" | "postalCode">[]) {
  const address = addresses[0];
  return address
    ? [address.addressLine1, address.addressLine2, address.city, address.state, address.postalCode]
        .filter(Boolean)
        .join(", ")
    : "-";
}

export function memberCountryText(member: { country: Country | string }) {
  return countryLabel(member.country);
}

export function memberOrderTotal(orders: Pick<Order, "totalCnySnapshot">[]) {
  return orders.reduce((sum, order) => sum + order.totalCnySnapshot, 0);
}
