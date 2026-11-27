import type { ReactNode } from "react";

const TONES = {
  cream: { wrap: "bg-cream", kicker: "text-terracotta-ink", title: "", intro: "text-roast", rule: "border-espresso" },
  crema: { wrap: "grain bg-crema", kicker: "text-terracotta-ink", title: "", intro: "text-roast", rule: "border-espresso" },
  forest: { wrap: "grain bg-forest text-cream", kicker: "text-ochre", title: "!text-cream", intro: "text-cream/80", rule: "border-cream/40" },
  ochre: { wrap: "grain bg-ochre", kicker: "text-espresso", title: "", intro: "text-espresso/80", rule: "border-espresso" },
  terracotta: { wrap: "grain bg-terracotta text-cream", kicker: "text-ochre-wash", title: "!text-cream", intro: "text-cream/85", rule: "border-cream/40" },
} as const;

/** Editorial page masthead. Each section of the site gets its own colorway. */
export default function PageHeader({
  kicker,
  title,
  intro,
  tone = "cream",
  children,
  aside,
}: {
  kicker: string;
  title: ReactNode;
  intro?: ReactNode;
  tone?: keyof typeof TONES;
  children?: ReactNode;
  aside?: ReactNode;
}) {
  const t = TONES[tone];
  return (
    <header className={`${t.wrap} border-b-2 border-espresso`}>
      <div className="mx-auto max-w-page px-4 pb-8 pt-8 sm:px-6 sm:pb-10 sm:pt-12">
        <p className={`border-b-2 pb-2 text-[11.5px] font-bold uppercase tracking-label ${t.rule} ${t.kicker}`}>{kicker}</p>
        <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:items-end">
          <div>
            <h1 className={`font-serif text-[56px] leading-[0.9] tracking-[-0.02em] sm:text-display-lg ${t.title}`}>{title}</h1>
            {intro && <p className={`mt-4 max-w-2xl text-[17px] leading-relaxed ${t.intro}`}>{intro}</p>}
          </div>
          {aside}
        </div>
        {children && <div className="mt-6">{children}</div>}
      </div>
    </header>
  );
}
