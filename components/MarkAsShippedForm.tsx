"use client";

import { useActionState } from "react";
import { markAsShippedAction } from "@/lib/actions/admin-orders";
import { StatusMessage } from "@/components/StatusMessage";
import { SubmitButton } from "@/components/SubmitButton";

const initialState = { error: "", success: "" };

export function MarkAsShippedForm({ orderId, defaultTrackingNumber = "" }: { orderId: string; defaultTrackingNumber?: string }) {
  const [state, action] = useActionState(markAsShippedAction.bind(null, orderId), initialState);

  return (
    <form action={action} className="space-y-3">
      <StatusMessage error={state.error} success={state.success} />
      <label className="block">
        <span className="field-label">Tracking Number</span>
        <input className="field-input" name="trackingNumber" defaultValue={defaultTrackingNumber} required />
      </label>
      <SubmitButton variant="fine" className="w-full">
        Mark as Shipped
      </SubmitButton>
    </form>
  );
}
