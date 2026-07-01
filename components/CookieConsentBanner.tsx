"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  COOKIE_CONSENT_STORAGE_KEY,
  COOKIE_POLICY_VERSION,
  defaultCookieConsent,
  type CookieConsentPreferences
} from "@/lib/privacy";

type ConsentMode = "summary" | "settings";

function readStoredConsent() {
  try {
    const stored = window.localStorage.getItem(COOKIE_CONSENT_STORAGE_KEY);
    if (!stored) return null;
    const parsed = JSON.parse(stored) as CookieConsentPreferences;
    return parsed.version === COOKIE_POLICY_VERSION ? parsed : null;
  } catch {
    return null;
  }
}

function writeStoredConsent(consent: CookieConsentPreferences) {
  window.localStorage.setItem(COOKIE_CONSENT_STORAGE_KEY, JSON.stringify(consent));
  window.dispatchEvent(new CustomEvent("liori:cookie-consent-updated", { detail: consent }));
}

export function CookieConsentBanner() {
  const [isVisible, setIsVisible] = useState(false);
  const [mode, setMode] = useState<ConsentMode>("summary");
  const [preferences, setPreferences] = useState<CookieConsentPreferences>(() => defaultCookieConsent());

  useEffect(() => {
    const stored = readStoredConsent();
    if (stored) {
      setPreferences(stored);
      setIsVisible(false);
    } else {
      setIsVisible(true);
    }

    function openPreferences() {
      setPreferences(readStoredConsent() || defaultCookieConsent());
      setMode("settings");
      setIsVisible(true);
    }

    window.addEventListener("liori:open-cookie-preferences", openPreferences);
    return () => window.removeEventListener("liori:open-cookie-preferences", openPreferences);
  }, []);

  function saveConsent(nextConsent: CookieConsentPreferences) {
    const consent = {
      ...nextConsent,
      necessary: true as const,
      version: COOKIE_POLICY_VERSION,
      updatedAt: new Date().toISOString()
    };
    setPreferences(consent);
    writeStoredConsent(consent);
    setIsVisible(false);
    setMode("summary");
  }

  if (!isVisible) return null;

  return (
    <div className="fixed inset-x-0 bottom-0 z-[80] border-t border-gold/40 bg-card/96 px-4 py-5 shadow-soft backdrop-blur">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-5 md:flex-row md:items-start md:justify-between">
        <div className="max-w-3xl">
          <p className="section-kicker text-2xl">privacy choices</p>
          <h2 className="font-serif text-3xl font-semibold text-ink">Cookie Preferences</h2>
          <p className="mt-3 text-sm leading-6 text-muted">
            We use essential cookies for login, security, cart, checkout, and order functions. Optional cookies for preferences, analytics, or marketing are off unless you allow them.
          </p>
          <p className="mt-2 text-xs leading-5 text-muted">
            Learn more in our{" "}
            <Link href="/privacy" className="font-semibold text-ink underline decoration-gold underline-offset-4">
              Privacy Policy
            </Link>
            {" "}and{" "}
            <Link href="/cookies" className="font-semibold text-ink underline decoration-gold underline-offset-4">
              Cookie Policy
            </Link>
            .
          </p>

          {mode === "settings" ? (
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <label className="border border-gold/25 bg-paper/60 p-3 text-sm">
                <span className="flex items-start gap-3">
                  <input type="checkbox" checked disabled className="mt-1 accent-charcoal" />
                  <span>
                    <strong className="block text-ink">Essential</strong>
                    <span className="text-muted">Required for accounts, checkout, security, and order access.</span>
                  </span>
                </span>
              </label>
              {[
                ["preferences", "Preferences", "Remember display choices and site settings."],
                ["analytics", "Analytics", "Help us understand store usage in aggregate."],
                ["marketing", "Marketing", "Support advertising, retargeting, or campaign measurement."]
              ].map(([key, title, description]) => (
                <label key={key} className="border border-gold/25 bg-paper/60 p-3 text-sm">
                  <span className="flex items-start gap-3">
                    <input
                      type="checkbox"
                      checked={Boolean(preferences[key as keyof CookieConsentPreferences])}
                      onChange={(event) =>
                        setPreferences((current) => ({
                          ...current,
                          [key]: event.target.checked
                        }))
                      }
                      className="mt-1 accent-charcoal"
                    />
                    <span>
                      <strong className="block text-ink">{title}</strong>
                      <span className="text-muted">{description}</span>
                    </span>
                  </span>
                </label>
              ))}
            </div>
          ) : null}
        </div>

        <div className="flex shrink-0 flex-col gap-2 sm:flex-row md:w-72 md:flex-col">
          {mode === "settings" ? (
            <>
              <button type="button" className="dark-button" onClick={() => saveConsent(preferences)}>
                Save Choices
              </button>
              <button type="button" className="fine-button" onClick={() => setMode("summary")}>
                Back
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                className="dark-button"
                onClick={() =>
                  saveConsent({
                    version: COOKIE_POLICY_VERSION,
                    necessary: true,
                    preferences: true,
                    analytics: true,
                    marketing: true,
                    updatedAt: new Date().toISOString()
                  })
                }
              >
                Accept All
              </button>
              <button type="button" className="fine-button" onClick={() => saveConsent(defaultCookieConsent())}>
                Reject Non-Essential
              </button>
              <button type="button" className="fine-button" onClick={() => setMode("settings")}>
                Customize
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
