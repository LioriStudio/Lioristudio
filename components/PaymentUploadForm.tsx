"use client";

import { useActionState } from "react";
import { uploadPaymentScreenshotAction } from "@/lib/actions/orders";
import { StatusMessage } from "@/components/StatusMessage";
import { SubmitButton } from "@/components/SubmitButton";

const initialState = { error: "", success: "" };

export function PaymentUploadForm({ orderId }: { orderId: string }) {
  const [state, formAction] = useActionState(
    uploadPaymentScreenshotAction.bind(null, orderId),
    initialState
  );

  return (
    <form action={formAction} className="space-y-4">
      <StatusMessage error={state.error} success={state.success} />
      <label className="block">
        <span className="field-label">Payment Screenshot</span>
        <input
          className="field-input file:mr-4 file:border-0 file:bg-charcoal file:px-4 file:py-2 file:text-sm file:font-semibold file:text-card"
          type="file"
          name="paymentScreenshot"
          accept="image/jpeg,image/png,image/webp"
          required
        />
      </label>
      <SubmitButton pendingLabel="Uploading..." className="w-full sm:w-auto">
        Upload Screenshot
      </SubmitButton>
    </form>
  );
}
