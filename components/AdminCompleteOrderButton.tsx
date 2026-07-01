"use client";

import { adminConfirmOrderReceivedAction } from "@/lib/actions/admin-orders";

export function AdminCompleteOrderButton({ orderId }: { orderId: string }) {
  return (
    <form
      action={adminConfirmOrderReceivedAction.bind(null, orderId)}
      onSubmit={(event) => {
        if (!window.confirm("Mark this shipped order as received?")) {
          event.preventDefault();
          return;
        }

        if (!window.confirm("Confirm completing this order now?")) {
          event.preventDefault();
        }
      }}
    >
      <button type="submit" className="fine-button w-full px-4 py-2">
        Received
      </button>
    </form>
  );
}
