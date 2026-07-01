"use client";

import { useActionState } from "react";
import { resetPasswordWithTokenAction } from "@/lib/actions/password-reset";
import { StatusMessage } from "@/components/StatusMessage";
import { SubmitButton } from "@/components/SubmitButton";

const initialState = { error: "", success: "" };

export function ResetPasswordForm({ token }: { token: string }) {
  const [state, formAction] = useActionState(resetPasswordWithTokenAction.bind(null, token), initialState);

  return (
    <form action={formAction} className="space-y-5">
      <StatusMessage error={state.error} success={state.success} />
      <label className="block">
        <span className="field-label">New Password</span>
        <input className="field-input" type="password" name="password" autoComplete="new-password" minLength={8} required />
      </label>
      <label className="block">
        <span className="field-label">Confirm Password</span>
        <input className="field-input" type="password" name="confirmPassword" autoComplete="new-password" minLength={8} required />
      </label>
      <SubmitButton className="w-full" pendingLabel="Updating...">
        Update Password
      </SubmitButton>
    </form>
  );
}
