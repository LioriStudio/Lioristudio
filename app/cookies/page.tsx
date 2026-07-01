import { COOKIE_POLICY_VERSION } from "@/lib/privacy";

const cookieRows = [
  {
    category: "Essential",
    status: "Always active",
    purpose: "Login sessions, account security, cart, checkout, payment upload, order access, and fraud prevention.",
    examples: "liori_session and server-side security/session state."
  },
  {
    category: "Preferences",
    status: "Optional",
    purpose: "Remember display choices or store preferences.",
    examples: "Cookie consent preferences stored in your browser."
  },
  {
    category: "Analytics",
    status: "Optional",
    purpose: "Understand store usage in aggregate, such as page visits or checkout flow health.",
    examples: "No analytics provider is active unless added later and enabled by consent."
  },
  {
    category: "Marketing",
    status: "Optional",
    purpose: "Advertising measurement, retargeting, campaign performance, or social platform pixels.",
    examples: "No marketing provider is active unless added later and enabled by consent."
  }
];

export default function CookiePolicyPage() {
  return (
    <div className="page-shell py-14">
      <article className="ornate-panel mx-auto max-w-5xl p-7 sm:p-10">
        <p className="section-kicker">cookie notice</p>
        <h1 className="mt-2 font-serif text-5xl font-semibold">Cookie Policy</h1>
        <p className="mt-5 text-sm leading-6 text-muted">
          Version {COOKIE_POLICY_VERSION}. Liori Studio uses essential cookies and similar storage so the store can work. Optional categories are off unless you choose to allow them.
        </p>

        <div className="mt-8 overflow-x-auto">
          <table className="w-full min-w-[780px] text-left text-sm">
            <thead className="border-b border-gold/30 text-xs uppercase tracking-[0.14em] text-muted">
              <tr>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Purpose</th>
                <th className="px-4 py-3">Examples</th>
              </tr>
            </thead>
            <tbody>
              {cookieRows.map((row) => (
                <tr key={row.category} className="border-b border-gold/20">
                  <td className="px-4 py-4 font-semibold text-ink">{row.category}</td>
                  <td className="px-4 py-4 text-muted">{row.status}</td>
                  <td className="px-4 py-4 text-muted">{row.purpose}</td>
                  <td className="px-4 py-4 text-muted">{row.examples}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <section className="mt-8 space-y-4 text-sm leading-6 text-muted">
          <h2 className="font-serif text-3xl font-semibold text-ink">Your Choices</h2>
          <p>
            When you first visit the site, you can accept all cookies, reject non-essential cookies, or customize optional categories. You can reopen Cookie Preferences from the footer at any time.
          </p>
          <p>
            Essential cookies cannot be switched off through this banner because they are needed for login, cart, checkout, payment upload, security, and order access. You may block cookies in your browser, but some store features may stop working.
          </p>
          <p>
            If optional analytics or marketing services are added later, they should only load after the related category is enabled.
          </p>
        </section>
      </article>
    </div>
  );
}
