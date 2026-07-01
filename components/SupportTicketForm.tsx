"use client";

import { useActionState } from "react";
import { createSupportTicketAction } from "@/lib/actions/support";
import { StatusMessage } from "@/components/StatusMessage";
import { SubmitButton } from "@/components/SubmitButton";

const initialState = { error: "", success: "" };

type SupportTicketFormProps = {
  defaultMessage?: string;
  defaultEmail?: string;
  defaultNickname?: string;
  lockEmail?: boolean;
};

export function SupportTicketForm({
  defaultMessage = "",
  defaultEmail = "",
  defaultNickname = "",
  lockEmail = false
}: SupportTicketFormProps) {
  const [state, formAction] = useActionState(createSupportTicketAction, initialState);

  return (
    <form action={formAction} className="space-y-5">
      <StatusMessage error={state.error} success={state.success} />
      <label className="block">
        <span className="field-label">Email</span>
        <input
          className="field-input"
          type="email"
          name="email"
          autoComplete="email"
          defaultValue={defaultEmail}
          readOnly={lockEmail}
          required
        />
        {lockEmail ? <span className="mt-2 block text-xs text-muted">Using your account email.</span> : null}
      </label>
      <label className="block">
        <span className="field-label">Nickname</span>
        <input className="field-input" name="nickname" autoComplete="name" defaultValue={defaultNickname} required />
      </label>
      <label className="block">
        <span className="field-label">Message</span>
        <textarea className="field-input min-h-40 resize-y" name="message" defaultValue={defaultMessage} required />
      </label>
      <SubmitButton className="w-full" pendingLabel="Submitting...">
        Submit Ticket
      </SubmitButton>
    </form>
  );
}
