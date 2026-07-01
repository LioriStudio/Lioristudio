import Link from "next/link";

export default function ForbiddenPage() {
  return (
    <div className="page-shell grid min-h-[65vh] place-items-center py-14 text-center">
      <div className="ornate-panel max-w-lg p-10">
        <p className="section-kicker">private</p>
        <h1 className="mt-2 font-serif text-5xl font-semibold">Access Restricted</h1>
        <p className="mt-4 text-muted">This area is reserved for the right account role.</p>
        <Link href="/" className="fine-button mt-8">Return Home</Link>
      </div>
    </div>
  );
}
