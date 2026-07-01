"use client";

import { useFormStatus } from "react-dom";
import clsx from "clsx";

type SubmitButtonProps = {
  children: React.ReactNode;
  pendingLabel?: string;
  variant?: "dark" | "fine";
  className?: string;
};

export function SubmitButton({
  children,
  pendingLabel = "Processing...",
  variant = "dark",
  className
}: SubmitButtonProps) {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      disabled={pending}
      className={clsx(variant === "dark" ? "dark-button" : "fine-button", className)}
    >
      {pending ? pendingLabel : children}
    </button>
  );
}
