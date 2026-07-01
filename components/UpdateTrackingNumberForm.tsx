"use client";

import { useActionState } from "react";
import { updateTrackingNumberAction } from "@/lib/actions/admin-orders";
import { StatusMessage } from "@/components/StatusMessage";
import { SubmitButton } from "@/components/SubmitButton";

const initialState = { error: "", success: "" };

export function UpdateTrackingNumberForm({ orderId, trackingNumber }: { orderId: string; trackingNumber: string }) {
  const [state, action] = useActionState(updateTrackingNumberAction.bind(null, orderId), initialState);

  return (
    <form action={action} className="space-y-3">
      <StatusMessage error={state.error} success={state.success} />
      <label className="block">
        <span className="field-label">Edit Tracking Number</span>
        <input className="field-input" name="trackingNumber" defaultValue={trackingNumber} required />
      </label>
      <SubmitButton variant="fine" className="w-full" pendingLabel="Updating...">
        Update Tracking Number
      </SubmitButton>
    </form>
  );
}
