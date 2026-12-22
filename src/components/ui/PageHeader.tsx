import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

type Crumb = { name: string; path: string };

export function PageHeader({
  crumbs,
  title,
  lead,
  image,
  children,
}: {
  crumbs: Crumb[];
  title: string;
  lead?: string;
  image?: { src: string; alt: string; position?: string };
  children?: ReactNode;
}) {
  return (
    <section className="relative overflow-hidden bg-ink pt-28 md:pt-36">
      {image ? (
        <div className="absolute inset-0">
          <Image
            src={image.src}
            alt=""
            fill
            priority
            sizes="100vw"
            className="object-cover opacity-30"
            style={image.position ? { objectPosition: image.position } : undefined}
          />
          <div className="absolute inset-0 bg-linear-to-r from-ink via-ink/85 to-ink/40" />
        </div>
      ) : null}
      <div className="relative mx-auto max-w-7xl px-5 pb-14 md:px-8 md:pb-20">
        <nav aria-label="Okruszki">
          <ol className="flex flex-wrap items-center gap-2 text-sm text-fog">
            {crumbs.map((c, i) => (
              <li key={c.path} className="flex items-center gap-2">
                {i > 0 ? <span aria-hidden="true">/</span> : null}
                {i === crumbs.length - 1 ? (
                  <span aria-current="page" className="text-mist">{c.name}</span>
                ) : (
                  <Link href={c.path} className="hover:text-white hover:underline">{c.name}</Link>
                )}
              </li>
            ))}
          </ol>
        </nav>
        <h1 className="display wrap-long mt-6 max-w-4xl text-[2.6rem] sm:text-6xl lg:text-7xl">{title}</h1>
        {lead ? <p className="mt-6 max-w-2xl text-lg text-mist md:text-xl">{lead}</p> : null}
        {children ? <div className="mt-8 flex flex-wrap gap-3">{children}</div> : null}
      </div>
      <div className="light-rule" />
    </section>
  );
}
