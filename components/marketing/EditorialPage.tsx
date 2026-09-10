import Link from "next/link";
import Image from "next/image";
import type { LucideIcon } from "lucide-react";
import { ArrowRight } from "lucide-react";

type EditorialFeature = {
  icon: LucideIcon;
  title: string;
  copy: string;
};

type EditorialPageProps = {
  pageClassName?: string;
  eyebrow: string;
  title: string;
  accent: string;
  intro: string;
  image: string;
  imageAlt: string;
  imageClassName?: string;
  heroBackground?: string;
  heroHighlights?: string[];
  statement: string;
  statementCopy: string;
  features: EditorialFeature[];
};

export default function EditorialPage({
  pageClassName,
  eyebrow,
  title,
  accent,
  intro,
  image,
  imageAlt,
  statement,
  statementCopy,
  features,
  imageClassName,
  heroBackground,
  heroHighlights,
}: EditorialPageProps) {
  return (
    <main className={`lux-site lux-inner-page ${pageClassName ?? ""}`}>
      <section
        className={`lux-page-hero relative ${heroBackground ? "lux-page-hero--background min-h-screen flex flex-col" : ""}`}
      >
        {heroBackground ? (
          <>
            <Image
              className="lux-page-hero-bg absolute inset-0 w-full h-full object-cover object-[center_54%] z-0"
              src={heroBackground}
              alt="GrihaBandhu active construction site"
              aria-hidden="true"
              fill
              priority
              sizes="100vw"
            />
            <div className="lux-page-hero-bg-shade absolute inset-0 z-10" aria-hidden="true" />
          </>
        ) : null}
        <div className={`lux-page-hero-copy lux-reveal relative z-20 ${heroBackground ? "flex-1 flex flex-col justify-end pb-16 lg:pb-24" : ""}`}>
          <p className="lux-kicker">{eyebrow}</p>
          <h1>{title}<br /><em>{accent}</em></h1>
          <p>{intro}</p>
          <Link href="/contact" className="lux-button lux-button-dark">
            Start a conversation <ArrowRight size={16} />
          </Link>
          {heroHighlights?.length ? (
            <div className="lux-page-hero-highlights" aria-label="Service disciplines">
              {heroHighlights.map((highlight) => <span key={highlight}>{highlight}</span>)}
            </div>
          ) : null}
        </div>
        {!heroBackground ? (
          <div className={`lux-page-hero-image lux-reveal lux-delay-1 relative ${imageClassName ?? ""}`}>
            <Image
              src={image}
              alt={imageAlt}
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover"
            />
            <span>GrihaBandhu / 2026</span>
          </div>
        ) : null}
      </section>

      <section className="lux-statement">
        <p className="lux-kicker">Our point of view</p>
        <div>
          <h2>{statement}</h2>
          <p>{statementCopy}</p>
        </div>
      </section>

      <section className="lux-editorial-features">
        {features.map(({ icon: Icon, title: featureTitle, copy }, index) => (
          <article key={featureTitle}>
            <div className="lux-feature-topline">
              <span>0{index + 1}</span>
              <Icon size={25} strokeWidth={1.35} />
            </div>
            <h3>{featureTitle}</h3>
            <p>{copy}</p>
          </article>
        ))}
      </section>
    </main>
  );
}
