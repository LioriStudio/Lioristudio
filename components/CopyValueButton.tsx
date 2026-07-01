"use client";

import { useState } from "react";
import { Copy } from "lucide-react";

type CopyValueButtonProps = {
  value: string;
  label?: string;
  copiedLabel?: string;
  className?: string;
};

export function CopyValueButton({
  value,
  label = "Copy",
  copiedLabel = "Copied",
  className = "fine-button px-4 py-2"
}: CopyValueButtonProps) {
  const [copied, setCopied] = useState(false);

  async function copyValue() {
    await navigator.clipboard.writeText(value);
    setCopied(true);
  }

  return (
    <button type="button" onClick={copyValue} className={className}>
      <Copy size={14} /> {copied ? copiedLabel : label}
    </button>
  );
}
