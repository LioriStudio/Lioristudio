const steps = [
  "Place a soft measuring tape across the widest part of each nail.",
  "Record the width in millimeters for Thumb, Index, Middle, Ring, and Pinky.",
  "If you are between sizes, choose Custom and send your exact notes at checkout."
];

export default function HowToMeasurePage() {
  return (
    <div className="page-shell py-14">
      <div className="ornate-panel mx-auto max-w-4xl p-8 sm:p-12">
        <p className="section-kicker">custom sizing</p>
        <h1 className="mt-2 font-serif text-5xl font-semibold">How to Measure</h1>
        <div className="mt-10 grid gap-4">
          {steps.map((step, index) => (
            <div key={step} className="border border-gold/30 bg-card/70 p-5">
              <p className="text-xs uppercase tracking-[0.18em] text-gold">Step {index + 1}</p>
              <p className="mt-2 text-muted">{step}</p>
            </div>
          ))}
        </div>
        <div className="mt-8 border border-gold/30 bg-paper/70 p-5">
          <p className="font-serif text-2xl text-ink">Custom note example</p>
          <p className="mt-2 text-sm leading-6 text-muted">
            Thumb 15mm, Index 11mm, Middle 12mm, Ring 11mm, Pinky 8mm.
          </p>
        </div>
      </div>
    </div>
  );
}
