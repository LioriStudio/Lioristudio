import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Sparkles } from "lucide-react";

const values = [
  {
    title: "Handmade",
    body: "Each set is finished by hand with soft color, proportion, and surface detail in mind."
  },
  {
    title: "Custom Sizing",
    body: "Choose a standard fit or send your own measurements for a more personal set."
  },
  {
    title: "Elegant Packaging",
    body: "Quiet, gift-ready presentation inspired by vintage paper cards and fine studio objects."
  },
  {
    title: "Slow Beauty",
    body: "Designed for personal rituals, special moments, and polished everyday wear."
  }
];

export default function HomePage() {
  return (
    <div>
      <section className="page-shell grid min-h-[calc(100vh-5rem)] items-center gap-10 py-16 lg:grid-cols-[1.05fr_0.95fr] lg:py-20">
        <div className="max-w-3xl">
          <p className="section-kicker">atelier press-on nails</p>
          <h1 className="mt-5 font-serif text-6xl font-semibold leading-[0.92] tracking-normal text-ink sm:text-7xl lg:text-8xl">
            Liori Studio
          </h1>
          <p className="mt-7 max-w-xl text-lg leading-8 text-muted">
            Handcrafted press-on nails for elegant everyday rituals.
          </p>
          <div className="mt-10 flex flex-wrap gap-4">
            <Link href="/shop" className="dark-button">
              Shop Collection <ArrowUpRight size={16} />
            </Link>
            <Link href="/how-to-measure" className="fine-button">
              How to Measure
            </Link>
          </div>
        </div>

        <div className="relative mx-auto min-h-[540px] w-full max-w-[560px] lg:mx-0 lg:justify-self-end">
          <div className="absolute left-3 top-10 h-[76%] w-[66%] border border-gold/30 bg-card shadow-card">
            <Image
              src="/brand/paper-back.jpg"
              alt=""
              fill
              sizes="320px"
              className="object-cover opacity-25 grayscale"
            />
          </div>

          <div className="absolute right-0 top-0 h-[88%] w-[82%] overflow-hidden border border-gold/45 bg-card shadow-soft">
            <Image
              src="/brand/paper-front.png"
              alt="Liori Studio refined vintage card texture"
              fill
              sizes="(max-width: 1024px) 82vw, 460px"
              className="object-cover opacity-20"
              priority
            />
            <div className="absolute inset-5 border border-gold/35" />
            <div className="absolute inset-9 border border-gold/20" />

            <div className="relative z-10 flex h-full flex-col items-center justify-center px-8 text-center">
              <div className="mb-8 h-px w-24 bg-gold/60" />
              <div className="grid h-32 w-32 place-items-center border border-gold/45 bg-card/92 shadow-card">
                <Image
                  src="/brand/liori-logo.jpg"
                  alt="Liori Studio logo"
                  width={112}
                  height={112}
                  className="h-24 w-24 object-cover mix-blend-multiply"
                />
              </div>
              <p className="mt-8 font-serif text-5xl font-semibold leading-none text-ink">
                Liori
              </p>
              <p className="mt-3 text-xs font-semibold uppercase tracking-[0.24em] text-muted">
                Custom Handmade Nail Sets
              </p>
              <div className="mt-8 h-px w-24 bg-gold/60" />
            </div>
          </div>

          <div className="absolute bottom-0 left-0 w-[54%] overflow-hidden border border-gold/40 bg-paper shadow-card">
            <div className="relative aspect-[5/4]">
              <Image
                src="/brand/paper-front.png"
                alt=""
                fill
                sizes="300px"
                className="object-cover opacity-35 grayscale"
              />
              <div className="absolute inset-4 border border-gold/30 bg-card/35" />
            </div>
            <div className="relative border-t border-gold/30 bg-card/90 px-5 py-4">
              <p className="font-script text-3xl leading-none text-gold">slow beauty</p>
              <p className="mt-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">
                Liori Studio
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="page-shell pb-20">
        <div className="grid gap-4 md:grid-cols-4">
          {values.map((item) => (
            <article key={item.title} className="paper-card p-6">
              <Sparkles className="text-gold" size={18} />
              <h2 className="mt-5 font-serif text-3xl font-semibold">{item.title}</h2>
              <p className="mt-3 text-sm leading-6 text-muted">{item.body}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="page-shell pb-10">
        <div className="ornate-panel p-8 text-center sm:p-12">
          <p className="mx-auto max-w-3xl font-serif text-3xl leading-tight text-ink sm:text-4xl">
            Liori Studio creates refined press-on nail sets with a soft vintage aesthetic, designed for personal rituals, gifting, and special moments.
          </p>
        </div>
      </section>
    </div>
  );
}
