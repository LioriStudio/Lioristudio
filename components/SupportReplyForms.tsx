"use client";

import { useActionState } from "react";
import { adminReplyTicketAction, customerReplyTicketAction } from "@/lib/actions/support";
import { StatusMessage } from "@/components/StatusMessage";
import { SubmitButton } from "@/components/SubmitButton";

const initialState = { error: "", success: "" };

export function CustomerSupportReplyForm({ publicToken }: { publicToken: string }) {
  const [state, formAction] = useActionState(customerReplyTicketAction.bind(null, publicToken), initialState);

  return (
    <form action={formAction} className="space-y-4">
      <StatusMessage error={state.error} success={state.success} />
      <label className="block">
        <span className="field-label">Reply</span>
        <textarea className="field-input min-h-32 resize-y" name="message" required />
      </label>
      <SubmitButton pendingLabel="Sending...">Send Reply</SubmitButton>
    </form>
  );
}

export function AdminSupportReplyForm({ ticketId }: { ticketId: string }) {
  const [state, formAction] = useActionState(adminReplyTicketAction.bind(null, ticketId), initialState);

  return (
    <form action={formAction} className="space-y-4">
      <StatusMessage error={state.error} success={state.success} />
      <label className="block">
        <span className="field-label">Admin Reply</span>
        <textarea className="field-input min-h-32 resize-y" name="message" required />
      </label>
      <SubmitButton pendingLabel="Sending...">Send Reply</SubmitButton>
    </form>
  );
}
