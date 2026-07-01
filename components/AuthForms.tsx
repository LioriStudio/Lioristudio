"use client";

import Link from "next/link";
import { useActionState } from "react";
import { loginAction, registerAction } from "@/lib/actions/auth";
import { SubmitButton } from "@/components/SubmitButton";
import { StatusMessage } from "@/components/StatusMessage";
import { COUNTRY_OPTIONS } from "@/lib/constants";
import { PRIVACY_POLICY_VERSION } from "@/lib/privacy";

const initialState = { error: "", success: "" };

export function LoginForm({ next, notice }: { next?: string; notice?: string }) {
  const [state, formAction] = useActionState(loginAction, initialState);

  return (
    <form action={formAction} className="space-y-5">
      <input type="hidden" name="next" value={next || ""} />
      {notice ? <StatusMessage success={notice} /> : null}
      <StatusMessage error={state.error} success={state.success} />
      <label className="block">
        <span className="field-label">Email</span>
        <input className="field-input" type="email" name="email" autoComplete="email" required />
      </label>
      <label className="block">
        <span className="field-label">Password</span>
        <input className="field-input" type="password" name="password" autoComplete="current-password" required />
      </label>
      <SubmitButton className="w-full">Login</SubmitButton>
      <div className="text-right">
        <Link href="/support?type=password" className="text-sm font-semibold text-ink underline decoration-gold underline-offset-4">
          Forgot password?
        </Link>
      </div>
    </form>
  );
}

export function RegisterForm() {
  const [state, formAction] = useActionState(registerAction, initialState);

  return (
    <form action={formAction} className="space-y-5">
      <StatusMessage error={state.error} success={state.success} />
      <label className="block">
        <span className="field-label">Email</span>
        <input className="field-input" type="email" name="email" autoComplete="email" required />
      </label>
      <label className="block">
        <span className="field-label">Nickname</span>
        <input className="field-input" name="nickname" autoComplete="name" required />
      </label>
      <label className="block">
        <span className="field-label">Country</span>
        <select className="field-input" name="country" required defaultValue="">
          <option value="" disabled>
            Select your country
          </option>
          {COUNTRY_OPTIONS.map((country) => (
            <option key={country.value} value={country.value}>
              {country.label}
            </option>
          ))}
        </select>
      </label>
      <label className="block">
        <span className="field-label">Password</span>
        <input className="field-input" type="password" name="password" autoComplete="new-password" minLength={8} required />
      </label>
      <label className="block">
        <span className="field-label">Confirm Password</span>
        <input className="field-input" type="password" name="confirmPassword" autoComplete="new-password" minLength={8} required />
      </label>
      <input type="hidden" name="privacyPolicyVersion" value={PRIVACY_POLICY_VERSION} />
      <label className="flex items-start gap-3 border border-gold/25 bg-card/70 p-4 text-sm leading-6 text-muted">
        <input
          type="checkbox"
          name="privacyAccepted"
          className="mt-1 accent-charcoal"
          required
        />
        <span>
          I have read and agree to the{" "}
          <a href="/privacy" className="font-semibold text-ink underline decoration-gold underline-offset-4" target="_blank">
            Privacy Policy
          </a>
          {" "}and{" "}
          <a href="/cookies" className="font-semibold text-ink underline decoration-gold underline-offset-4" target="_blank">
            Cookie Policy
          </a>
          .
        </span>
      </label>
      <SubmitButton className="w-full">Create Account</SubmitButton>
    </form>
  );
}
