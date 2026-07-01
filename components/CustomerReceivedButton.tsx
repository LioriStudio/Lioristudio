"use client";

import { confirmOrderReceivedAction } from "@/lib/actions/orders";

export function CustomerReceivedButton({ orderId }: { orderId: string }) {
  return (
    <form
      action={confirmOrderReceivedAction.bind(null, orderId)}
      onSubmit={(event) => {
        if (!window.confirm("Please make sure you have received the package.")) {
          event.preventDefault();
          return;
        }

        if (!window.confirm("Confirm marking this order as received?")) {
          event.preventDefault();
        }
      }}
    >
      <button type="submit" className="fine-button px-4 py-2">
        Received
      </button>
    </form>
  );
}
