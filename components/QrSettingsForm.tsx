"use client";

import { useActionState } from "react";
import { updateQrSettingsAction } from "@/lib/actions/admin-settings";
import { StatusMessage } from "@/components/StatusMessage";
import { SubmitButton } from "@/components/SubmitButton";

type QrSettingsFormProps = {
  qrStatus: {
    alipay: boolean;
    wechat: boolean;
    whatsapp: boolean;
  };
};

const initialState = { error: "", success: "" };

export function QrSettingsForm({ qrStatus }: QrSettingsFormProps) {
  const [state, formAction] = useActionState(updateQrSettingsAction, initialState);

  return (
    <form action={formAction} className="ornate-panel space-y-6 p-6 md:p-8">
      <StatusMessage error={state.error} success={state.success} />
      <div>
        <p className="section-kicker">qr codes</p>
        <h3 className="font-serif text-4xl font-semibold">Payment & Contact QR Codes</h3>
        <p className="mt-3 text-sm leading-6 text-muted">
          Upload new QR images to replace the current Alipay, WeChat, or WhatsApp QR codes.
        </p>
      </div>

      <div className="grid gap-5 md:grid-cols-3">
        {[
          ["alipayQr", "Alipay QR", qrStatus.alipay],
          ["wechatQr", "WeChat QR", qrStatus.wechat],
          ["whatsappQr", "WhatsApp QR", qrStatus.whatsapp]
        ].map(([field, label, exists]) => (
          <label key={String(field)} className="block border border-gold/30 bg-card/65 p-5">
            <span className="field-label">{label}</span>
            <input
              className="field-input file:mr-4 file:border-0 file:bg-charcoal file:px-4 file:py-2 file:text-sm file:font-semibold file:text-card"
              type="file"
              name={String(field)}
              accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
            />
            <span className="mt-2 block text-xs text-muted">
              Current: {exists ? "Uploaded" : "Not uploaded"}
            </span>
          </label>
        ))}
      </div>

      <SubmitButton pendingLabel="Uploading..." className="w-full sm:w-auto">
        Save QR Images
      </SubmitButton>
    </form>
  );
}
