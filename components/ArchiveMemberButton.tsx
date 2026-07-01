"use client";

import { archiveMemberAction } from "@/lib/actions/admin-members";

export function ArchiveMemberButton({ memberId }: { memberId: string }) {
  return (
    <form
      action={archiveMemberAction.bind(null, memberId)}
      onSubmit={(event) => {
        if (!window.confirm("Delete this customer account?")) {
          event.preventDefault();
          return;
        }

        if (!window.confirm("Confirm deleting and archiving this account?")) {
          event.preventDefault();
        }
      }}
    >
      <button type="submit" className="fine-button px-4 py-2">
        Delete
      </button>
    </form>
  );
}
