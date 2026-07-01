"use client";

import { useActionState } from "react";
import { generateMemberPasswordResetLinkAction } from "@/lib/actions/admin-members";
import { CopyValueButton } from "@/components/CopyValueButton";
import { StatusMessage } from "@/components/StatusMessage";

type ResetLinkState = {
  error?: string;
  success?: string;
  resetUrl?: string;
};

const initialState: ResetLinkState = {};

export function MemberResetLinkButton({ memberId }: { memberId: string }) {
  const [state, action] = useActionState(generateMemberPasswordResetLinkAction.bind(null, memberId), initialState);

  return (
    <form action={action} className="space-y-2">
      <button type="submit" className="fine-button px-4 py-2">
        Generate Reset Link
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
