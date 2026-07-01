"use client";

export function CookiePreferencesButton() {
  return (
    <button
      type="button"
      className="underline decoration-gold underline-offset-4 transition hover:text-ink"
      onClick={() => window.dispatchEvent(new Event("liori:open-cookie-preferences"))}
    >
      Cookie Preferences
    </button>
  );
}
