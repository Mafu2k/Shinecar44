import Link from "next/link";
import { pickHomeProjects, type ProjectsBlock } from "@/lib/cms/home";
import { getProjects } from "@/lib/cms/projects";
import { CmsPicture } from "@/components/CmsPicture";
import { IconArrow } from "@/components/icons";
import { HOME_BACKGROUND_CLASS, toneFor } from "@/components/home/tone";

export async function ProjectsSection({
  block,
  headingId,
  priority,
}: {
  block: ProjectsBlock;
  headingId: string;
  priority: boolean;
}) {
  const projects = pickHomeProjects(await getProjects(), block.count);
  if (projects.length === 0) return null;
  const tone = toneFor(block.background);

  return (
    <section aria-labelledby={headingId} className={`${HOME_BACKGROUND_CLASS[block.background]} py-20 md:py-28`}>
      <div className="mx-auto max-w-7xl px-5 md:px-8">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <h2 id={headingId} className="display text-4xl md:text-6xl">
            {block.title}
          </h2>
          <Link href="/realizacje" className={`inline-flex items-center gap-2 font-semibold ${tone.link}`}>
            Wszystkie realizacje <IconArrow />
          </Link>
        </div>
        <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {projects.map((project, i) => (
            <li key={project.id} className={block.layout === "staggered" && i % 2 ? "lg:mt-16" : ""}>
              <Link href="/realizacje" className="group block">
                <div className="sweep aspect-[4/5] overflow-hidden bg-steel">
                  <CmsPicture
                    image={project.images[0]!}
                    sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
                    priority={priority && i === 0}
                    className="h-full w-full transition-transform duration-700 group-hover:scale-[1.03]"
                  />
                </div>
                <p className="heading mt-4 text-lg">{project.vehicle}</p>
                <p className={`text-sm ${tone.subtle}`}>{project.title}</p>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
