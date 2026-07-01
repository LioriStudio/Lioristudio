"use client";

import { useActionState } from "react";
import { generateTicketPasswordResetLinkAction } from "@/lib/actions/support";
import { CopyValueButton } from "@/components/CopyValueButton";
import { StatusMessage } from "@/components/StatusMessage";

type ResetLinkState = {
  error?: string;
  success?: string;
  resetUrl?: string;
};

const initialState: ResetLinkState = {};

export function TicketResetLinkButton({ ticketId }: { ticketId: string }) {
  const [state, action] = useActionState(generateTicketPasswordResetLinkAction.bind(null, ticketId), initialState);

  return (
    <form action={action} className="space-y-3">
      <button type="submit" className="fine-button px-4 py-2">
        Generate Password Reset Link
      </button>
      <StatusMessage error={state.error} success={state.success} />
      {state.resetUrl ? (
        <div className="space-y-2 border border-gold/35 bg-paper p-3 text-xs">
          <p className="break-all font-mono text-ink">{state.resetUrl}</p>
          <CopyValueButton value={state.resetUrl} label="Copy Link" className="fine-button px-3 py-2" />
        </div>
      ) : null}
    </form>
  );
}
