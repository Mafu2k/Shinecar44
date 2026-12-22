import Link from "next/link";
import { Suspense } from "react";
import type { Metadata } from "next";
import { getProjects } from "@/lib/cms/projects";
import { pageMetadata } from "@/lib/seo";
import { breadcrumbJsonLd } from "@/lib/jsonld";
import { JsonLd } from "@/components/JsonLd";
import { PageHeader } from "@/components/ui/PageHeader";
import { CtaBand } from "@/components/ui/CtaBand";
import { GalleryGrid } from "@/components/gallery/GalleryGrid";
import { IconArrow } from "@/components/icons";

export const metadata: Metadata = pageMetadata({
  title: "Realizacje: korekta lakieru, ceramika, PPF",
  description:
    "Zobacz auta, które przeszły przez nasze studio w Knurowie: korekta lakieru, powłoki, woski, folie PPF i pranie tapicerki. Lista prac przy każdym aucie.",
  path: "/realizacje",
});

const crumbs = [
  { name: "Start", path: "/" },
  { name: "Realizacje", path: "/realizacje" },
];

async function Projects() {
  const projects = await getProjects();
  if (projects.length === 0) {
    return (
      <div className="border border-white/15 p-8 md:p-12">
        <p className="heading max-w-2xl text-2xl md:text-3xl">Nowe realizacje pojawią się tu wkrótce.</p>
        <Link href="/uslugi" className="btn btn-red mt-8">
          Zobacz usługi <IconArrow />
        </Link>
      </div>
    );
  }
  return <GalleryGrid items={projects} priority />;
}

export default function RealizacjePage() {
  return (
    <>
      <PageHeader
        crumbs={crumbs}
        title="Realizacje"
        lead="Kilka aut, które ostatnio wyjechały z naszego studia, razem z listą tego, co przy nich zrobiliśmy."
      />
      <section className="bg-ink py-16 md:py-24">
        <div className="mx-auto max-w-6xl px-5 md:px-8">
          <Suspense fallback={<div aria-busy="true" className="min-h-[40rem]" />}>
            <Projects />
          </Suspense>
        </div>
      </section>
      <CtaBand title="Twoje auto może być następne" />
      <JsonLd data={breadcrumbJsonLd(crumbs)} />
    </>
  );
}
