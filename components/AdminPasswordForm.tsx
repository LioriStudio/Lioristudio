"use client";

import { useActionState } from "react";
import { updateAdminPasswordAction } from "@/lib/actions/admin-settings";
import { StatusMessage } from "@/components/StatusMessage";
import { SubmitButton } from "@/components/SubmitButton";

const initialState = { error: "", success: "" };

export function AdminPasswordForm() {
  const [state, formAction] = useActionState(updateAdminPasswordAction, initialState);

  return (
    <form action={formAction} className="ornate-panel space-y-6 p-6 md:p-8">
      <StatusMessage error={state.error} success={state.success} />
      <div>
        <p className="section-kicker">account security</p>
        <h3 className="font-serif text-4xl font-semibold">Admin Password</h3>
        <p className="mt-3 text-sm leading-6 text-muted">
          Update the password for the currently signed-in admin account.
        </p>
      </div>

      <div className="grid gap-5 md:grid-cols-3">
        <label className="block">
          <span className="field-label">Current Password</span>
          <input
            className="field-input"
            type="password"
            name="currentPassword"
            autoComplete="current-password"
            required
          />
        </label>
        <label className="block">
          <span className="field-label">New Password</span>
          <input
            className="field-input"
            type="password"
            name="newPassword"
            autoComplete="new-password"
            minLength={8}
            required
          />
        </label>
        <label className="block">
          <span className="field-label">Confirm New Password</span>
          <input
            className="field-input"
            type="password"
            name="confirmPassword"
            autoComplete="new-password"
            minLength={8}
            required
          />
        </label>
      </div>

      <SubmitButton pendingLabel="Updating..." className="w-full sm:w-auto">
        Update Password
      </SubmitButton>
    </form>
  );
}
