"use client";

import { useActionState, useState } from "react";
import { resetMemberPasswordAction } from "@/lib/actions/admin-members";
import { SubmitButton } from "@/components/SubmitButton";

type ResetState = {
  error?: string;
  success?: string;
  temporaryPassword?: string;
};

const initialState: ResetState = {};

export function ResetMemberPasswordButton({ memberId }: { memberId: string }) {
  const [state, action] = useActionState(resetMemberPasswordAction.bind(null, memberId), initialState);
  const [confirming, setConfirming] = useState(false);

  return (
    <form action={action} className="space-y-2">
      {confirming ? (
        <div className="space-y-2 border border-gold/35 bg-paper p-3 text-xs text-muted">
          <p>Generate a temporary password and sign this member out?</p>
          <div className="flex flex-wrap gap-2">
            <SubmitButton pendingLabel="Resetting..." variant="fine" className="px-3 py-2">
              Confirm Reset
            </SubmitButton>
            <button type="button" className="fine-button px-3 py-2" onClick={() => setConfirming(false)}>
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <button type="button" className="fine-button px-4 py-2" onClick={() => setConfirming(true)}>
          Reset Password
        </button>
      )}
      {state.error ? <p className="text-xs text-red-700">{state.error}</p> : null}
      {state.temporaryPassword ? (
        <div className="border border-gold/35 bg-paper px-3 py-2 text-xs text-muted">
          <p>{state.success}</p>
          <p className="mt-1 font-mono text-sm font-semibold text-ink">{state.temporaryPassword}</p>
        </div>
      ) : null}
    </form>
  );
}
