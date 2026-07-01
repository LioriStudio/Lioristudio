"use client";

import { useActionState, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { changePasswordAction, updateProfileAction, saveAddressesAction } from "@/lib/actions/account";
import { COUNTRY_OPTIONS } from "@/lib/constants";
import { StatusMessage } from "@/components/StatusMessage";
import { SubmitButton } from "@/components/SubmitButton";

type AddressRow = {
  id: string;
  label: string;
  state: string;
  city: string;
  addressLine1: string;
  addressLine2: string;
  postalCode: string;
  isDefault: boolean;
};

const initialState = { error: "", success: "" };

export function ProfileForm({
  user
}: {
  user: { email: string; nickname: string; country: string; phone: string };
}) {
  const [state, formAction] = useActionState(updateProfileAction, initialState);

  return (
    <form action={formAction} className="ornate-panel space-y-5 p-6 md:p-8">
      <div>
        <p className="section-kicker">profile</p>
        <h2 className="font-serif text-4xl font-semibold">My Account</h2>
      </div>
      <StatusMessage error={state.error} success={state.success} />
      <div className="grid gap-5 md:grid-cols-2">
        <label className="block">
          <span className="field-label">Email</span>
          <input className="field-input" name="email" type="email" defaultValue={user.email} required />
        </label>
        <label className="block">
          <span className="field-label">Nickname</span>
          <input className="field-input" name="nickname" defaultValue={user.nickname} required />
        </label>
      </div>
      <div className="grid gap-5 md:grid-cols-2">
        <label className="block">
          <span className="field-label">Country</span>
          <select className="field-input" name="country" defaultValue={user.country} required>
            {COUNTRY_OPTIONS.map((country) => (
              <option key={country.value} value={country.value}>
                {country.label}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="field-label">Phone</span>
          <input className="field-input" name="phone" defaultValue={user.phone} autoComplete="tel" />
        </label>
      </div>
      <SubmitButton pendingLabel="Saving profile..." className="w-full sm:w-auto">
        Save Profile
      </SubmitButton>
    </form>
  );
}

export function AddressBookForm({ addresses }: { addresses: AddressRow[] }) {
  const [state, formAction] = useActionState(saveAddressesAction, initialState);
  const [rows, setRows] = useState<AddressRow[]>(
    addresses.length
      ? addresses
      : [
          {
            id: "",
            label: "Default",
            state: "",
            city: "",
            addressLine1: "",
            addressLine2: "",
            postalCode: "",
            isDefault: true
          }
        ]
  );

  function addRow() {
    setRows((current) => [
      ...current,
      {
        id: "",
        label: "",
        state: "",
        city: "",
        addressLine1: "",
        addressLine2: "",
        postalCode: "",
        isDefault: current.length === 0
      }
    ]);
  }

  function removeRow(index: number) {
    setRows((current) => {
      const next = current.filter((_, rowIndex) => rowIndex !== index);
      if (next.length && !next.some((row) => row.isDefault)) next[0] = { ...next[0], isDefault: true };
      return next;
    });
  }

  function setDefault(index: number) {
    setRows((current) => current.map((row, rowIndex) => ({ ...row, isDefault: rowIndex === index })));
  }

  return (
    <form action={formAction} className="ornate-panel space-y-5 p-6 md:p-8">
      <input type="hidden" name="addressCount" value={rows.length} />
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="section-kicker">addresses</p>
          <h2 className="font-serif text-4xl font-semibold">Shipping Addresses</h2>
        </div>
        <button type="button" onClick={addRow} className="fine-button px-4 py-2">
          <Plus size={16} /> Add Address
        </button>
      </div>
      <StatusMessage error={state.error} success={state.success} />

      <div className="space-y-5">
        {rows.map((row, index) => (
          <section key={`${row.id}-${index}`} className="border border-gold/30 bg-card/65 p-5">
            <input type="hidden" name={`address_${index}_id`} value={row.id} />
            <div className="mb-4 flex items-center justify-between gap-4">
              <label className="flex items-center gap-2 text-sm text-muted">
                <input
                  type="radio"
                  name="defaultAddress"
                  value={index}
                  checked={row.isDefault}
                  onChange={() => setDefault(index)}
                  className="accent-charcoal"
                />
                Default address
              </label>
              <button type="button" onClick={() => removeRow(index)} className="fine-button px-3 py-2" aria-label="Remove address">
                <Trash2 size={15} />
              </button>
            </div>

            <div className="grid gap-5 md:grid-cols-2">
              <label className="block">
                <span className="field-label">Label optional</span>
                <input className="field-input" name={`address_${index}_label`} defaultValue={row.label} placeholder="Home" />
              </label>
              <label className="block">
                <span className="field-label">Postal Code</span>
                <input className="field-input" name={`address_${index}_postalCode`} defaultValue={row.postalCode} required />
              </label>
            </div>
            <div className="mt-5 grid gap-5 md:grid-cols-2">
              <label className="block">
                <span className="field-label">State / Province</span>
                <input className="field-input" name={`address_${index}_state`} defaultValue={row.state} />
              </label>
              <label className="block">
                <span className="field-label">City</span>
                <input className="field-input" name={`address_${index}_city`} defaultValue={row.city} />
              </label>
            </div>
            <label className="mt-5 block">
              <span className="field-label">Address Line 1</span>
              <textarea className="field-input min-h-24" name={`address_${index}_addressLine1`} defaultValue={row.addressLine1} required />
            </label>
            <label className="mt-5 block">
              <span className="field-label">Address Line 2 optional</span>
              <input className="field-input" name={`address_${index}_addressLine2`} defaultValue={row.addressLine2} />
            </label>
          </section>
        ))}
      </div>

      <SubmitButton pendingLabel="Saving addresses..." className="w-full sm:w-auto">
        Save Addresses
      </SubmitButton>
    </form>
  );
}

export function ChangePasswordForm() {
  const [state, formAction] = useActionState(changePasswordAction, initialState);

  return (
    <form action={formAction} className="ornate-panel space-y-5 p-6 md:p-8">
      <div>
        <p className="section-kicker">security</p>
        <h2 className="font-serif text-4xl font-semibold">Change Password</h2>
      </div>
      <StatusMessage error={state.error} success={state.success} />
      <label className="block">
        <span className="field-label">Current Password</span>
        <input className="field-input" name="currentPassword" type="password" autoComplete="current-password" required />
      </label>
      <div className="grid gap-5 md:grid-cols-2">
        <label className="block">
          <span className="field-label">New Password</span>
          <input className="field-input" name="newPassword" type="password" autoComplete="new-password" minLength={8} required />
        </label>
        <label className="block">
          <span className="field-label">Confirm New Password</span>
          <input className="field-input" name="confirmPassword" type="password" autoComplete="new-password" minLength={8} required />
        </label>
      </div>
      <SubmitButton pendingLabel="Updating password..." className="w-full sm:w-auto">
        Update Password
      </SubmitButton>
    </form>
  );
}
