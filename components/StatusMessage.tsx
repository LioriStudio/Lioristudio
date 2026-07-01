import clsx from "clsx";

type StatusMessageProps = {
  error?: string;
  success?: string;
};

export function StatusMessage({ error, success }: StatusMessageProps) {
  if (!error && !success) return null;

  return (
    <p
      className={clsx(
        "border px-4 py-3 text-sm",
        error
          ? "border-red-200 bg-red-50 text-red-700"
          : "border-gold/40 bg-paper text-muted"
      )}
      role="status"
    >
      {error || success}
    </p>
  );
}
