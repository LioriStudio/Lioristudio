"use client";

import { useActionState } from "react";
import { updateCurrencySettingsAction } from "@/lib/actions/admin-settings";
import { CURRENCY_SETTING_OPTIONS } from "@/lib/constants";
import { formatCny, formatRate } from "@/lib/format";
import { StatusMessage } from "@/components/StatusMessage";
import { SubmitButton } from "@/components/SubmitButton";

type Setting = {
  currency: string;
  cnyToLocalRate: number;
  shippingFeeCny: number;
};

const initialState = { error: "", success: "" };

export function CurrencySettingsForm({ settings }: { settings: Setting[] }) {
  const [state, formAction] = useActionState(updateCurrencySettingsAction, initialState);

  function findSetting(currency: string) {
    return settings.find((setting) => setting.currency === currency);
  }

  return (
    <form action={formAction} className="ornate-panel space-y-6 p-6 md:p-8">
      <StatusMessage error={state.error} success={state.success} />

      <div className="grid gap-5">
        {CURRENCY_SETTING_OPTIONS.map((option) => {
          const setting = findSetting(option.currency);
          return (
            <section key={option.currency} className="border border-gold/30 bg-card/65 p-5">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <p className="text-xs uppercase tracking-[0.18em] text-gold">
                    {option.countryLabel}
                  </p>
                  <h3 className="font-serif text-3xl font-semibold">{option.currencyLabel}</h3>
                </div>
                <p className="text-sm text-muted">
                  Current: 1 CNY = {formatRate(setting?.cnyToLocalRate || 1)} {option.currency}
                </p>
              </div>

              <div className="mt-5 grid gap-5 md:grid-cols-2">
                <label className="block">
                  <span className="field-label">Exchange Rate: 1 CNY = ? {option.currency}</span>
                  <input
                    className="field-input"
                    name={`rate_${option.currency}`}
                    type="number"
                    min="0.0001"
                    step="0.0001"
                    defaultValue={setting ? (setting.cnyToLocalRate / 10000).toFixed(4) : ""}
                    required
                  />
                </label>
                <label className="block">
                  <span className="field-label">Shipping Fee in CNY</span>
                  <input
                    className="field-input"
                    name={`shipping_${option.currency}`}
                    type="number"
                    min="0"
                    step="0.01"
                    defaultValue={setting ? (setting.shippingFeeCny / 100).toFixed(2) : "0.00"}
                    required
                  />
                  <span className="mt-2 block text-xs text-muted">
                    Current shipping: {formatCny(setting?.shippingFeeCny || 0)}
                  </span>
                </label>
              </div>
            </section>
          );
        })}
      </div>

      <SubmitButton pendingLabel="Saving settings..." className="w-full sm:w-auto">
        Save Currency Settings
      </SubmitButton>
    </form>
  );
}
