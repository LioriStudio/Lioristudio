"use client";

import { useMemo, useState } from "react";
import { useActionState } from "react";
import { createCartOrderAction } from "@/lib/actions/orders";
import { StatusMessage } from "@/components/StatusMessage";
import { SubmitButton } from "@/components/SubmitButton";
import { countryLabel } from "@/lib/format";

const initialState = { error: "", success: "" };

type CheckoutFormProps = {
  email: string;
  nickname: string;
  phone: string;
  country: string;
  addresses: {
    id: string;
    label: string;
    state: string;
    city: string;
    addressLine1: string;
    addressLine2: string;
    postalCode: string;
    isDefault: boolean;
  }[];
};

export function CheckoutForm({
  email,
  nickname,
  phone,
  country,
  addresses
}: CheckoutFormProps) {
  const [state, formAction] = useActionState(createCartOrderAction, initialState);
  const initialAddress = useMemo(
    () => addresses.find((address) => address.isDefault) || addresses[0],
    [addresses]
  );
  const [selectedAddressId, setSelectedAddressId] = useState(initialAddress?.id || "");
  const [shipping, setShipping] = useState({
    state: initialAddress?.state || "",
    city: initialAddress?.city || "",
    addressLine1: initialAddress?.addressLine1 || "",
    addressLine2: initialAddress?.addressLine2 || "",
    postalCode: initialAddress?.postalCode || ""
  });

  function selectAddress(addressId: string) {
    setSelectedAddressId(addressId);
    const address = addresses.find((item) => item.id === addressId);
    if (!address) return;
    setShipping({
      state: address.state,
      city: address.city,
      addressLine1: address.addressLine1,
      addressLine2: address.addressLine2,
      postalCode: address.postalCode
    });
  }

  return (
    <form action={formAction} className="ornate-panel space-y-5 p-6 md:p-8">
      <StatusMessage error={state.error} success={state.success} />
      <div className="grid gap-5 md:grid-cols-2">
        <label className="block">
          <span className="field-label">Full Name</span>
          <input className="field-input" name="fullName" defaultValue={nickname} required />
        </label>
        <label className="block">
          <span className="field-label">Phone</span>
          <input className="field-input" name="phone" defaultValue={phone} required />
        </label>
      </div>
      <label className="block">
        <span className="field-label">Email</span>
        <input className="field-input" name="email" type="email" defaultValue={email} required />
      </label>
      <div className="grid gap-5 md:grid-cols-3">
        <label className="block">
          <span className="field-label">Country</span>
          <input type="hidden" name="country" value={country} />
          <input className="field-input" value={countryLabel(country)} readOnly />
        </label>
        {addresses.length > 1 ? (
          <label className="block md:col-span-2">
            <span className="field-label">Saved Address</span>
            <select
              className="field-input"
              value={selectedAddressId}
              onChange={(event) => selectAddress(event.target.value)}
            >
              {addresses.map((address, index) => (
                <option key={address.id} value={address.id}>
                  {address.label || `Address ${index + 1}`} - {address.city || address.addressLine1}
                </option>
              ))}
            </select>
          </label>
        ) : null}
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <label className="block">
          <span className="field-label">State / Province</span>
          <input
            className="field-input"
            name="state"
            value={shipping.state}
            onChange={(event) => setShipping((current) => ({ ...current, state: event.target.value }))}
            required
          />
        </label>
        <label className="block">
          <span className="field-label">City</span>
          <input
            className="field-input"
            name="city"
            value={shipping.city}
            onChange={(event) => setShipping((current) => ({ ...current, city: event.target.value }))}
            required
          />
        </label>
      </div>
      <label className="block">
        <span className="field-label">Address Line 1</span>
        <textarea
          className="field-input min-h-28"
          name="addressLine1"
          value={shipping.addressLine1}
          onChange={(event) => setShipping((current) => ({ ...current, addressLine1: event.target.value }))}
          required
        />
      </label>
      <label className="block">
        <span className="field-label">Address Line 2 optional</span>
        <input
          className="field-input"
          name="addressLine2"
          value={shipping.addressLine2}
          onChange={(event) => setShipping((current) => ({ ...current, addressLine2: event.target.value }))}
        />
      </label>
      <div className="grid gap-5 md:grid-cols-2">
        <label className="block">
          <span className="field-label">Postal Code</span>
          <input
            className="field-input"
            name="postalCode"
            value={shipping.postalCode}
            onChange={(event) => setShipping((current) => ({ ...current, postalCode: event.target.value }))}
            required
          />
        </label>
        <label className="block">
          <span className="field-label">Order Note optional</span>
          <input className="field-input" name="orderNote" />
        </label>
      </div>
      <SubmitButton pendingLabel="Creating order..." className="w-full sm:w-auto">
        Continue to Payment
      </SubmitButton>
    </form>
  );
}
