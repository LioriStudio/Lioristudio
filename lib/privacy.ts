export const PRIVACY_POLICY_VERSION = "2026-06-30";
export const COOKIE_POLICY_VERSION = "2026-06-30";
export const COOKIE_CONSENT_STORAGE_KEY = `liori_cookie_consent_${COOKIE_POLICY_VERSION}`;

export type CookieConsentPreferences = {
  version: string;
  necessary: true;
  preferences: boolean;
  analytics: boolean;
  marketing: boolean;
  updatedAt: string;
};

export function defaultCookieConsent(): CookieConsentPreferences {
  return {
    version: COOKIE_POLICY_VERSION,
    necessary: true,
    preferences: false,
    analytics: false,
    marketing: false,
    updatedAt: new Date().toISOString()
  };
}
