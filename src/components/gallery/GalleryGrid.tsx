"use client";

import { useRef, useState } from "react";
import { CmsPicture } from "@/components/CmsPicture";
import { IconCheck, IconClose } from "@/components/icons";
import type { Project } from "@/lib/cms/projects";

type Active = { project: Project; index: number };

export function GalleryGrid({ items, priority = false }: { items: readonly Project[]; priority?: boolean }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [active, setActive] = useState<Active | null>(null);

  function open(project: Project, index: number) {
    setActive({ project, index });
    dialogRef.current?.showModal();
  }

  const activeImage = active ? active.project.images[active.index] : undefined;

  return (
    <>
      <ul className="grid gap-x-6 gap-y-14 sm:grid-cols-2">
        {items.map((item, i) => {
          const [cover, ...rest] = item.images;
          if (!cover) return null;
          return (
            <li key={item.id} className={i % 2 ? "sm:mt-24" : ""}>
              <button
                type="button"
                onClick={() => open(item, 0)}
                aria-label={`Powiększ zdjęcie: ${item.vehicle}`}
                className="sweep group block aspect-[4/5] w-full overflow-hidden bg-steel"
              >
                <CmsPicture
                  image={cover}
                  sizes="(min-width: 1152px) 532px, (min-width: 640px) 50vw, 100vw"
                  priority={priority && i < 2}
                  className="h-full w-full transition-transform duration-700 group-hover:scale-[1.02]"
                />
              </button>
              {rest.length > 0 ? (
                <ul className="mt-2 grid grid-cols-4 gap-2" aria-label={`Więcej zdjęć: ${item.vehicle}`}>
                  {rest.map((image, j) => (
                    <li key={`${image.url}-${j}`}>
                      <button
                        type="button"
                        onClick={() => open(item, j + 1)}
                        aria-label={`Powiększ zdjęcie ${j + 2} z ${item.images.length}: ${item.vehicle}`}
                        className="group block aspect-square w-full overflow-hidden bg-steel"
                      >
                        <CmsPicture
                          image={image}
                          sizes="(min-width: 640px) 12vw, 25vw"
                          className="h-full w-full transition-transform duration-700 group-hover:scale-[1.04]"
                        />
                      </button>
                    </li>
                  ))}
                </ul>
              ) : null}
              <h2 className="display mt-6 text-3xl">{item.vehicle}</h2>
              <p className="mt-1 text-fog">{item.title}</p>
              {item.services.length > 0 ? (
                <ul className="mt-4 space-y-2">
                  {item.services.map((s, j) => (
                    <li key={`${s}-${j}`} className="flex gap-3 text-mist">
                      <IconCheck className="mt-1 shrink-0 text-red-hot" /> {s}
                    </li>
                  ))}
                </ul>
              ) : null}
            </li>
          );
        })}
      </ul>

      <dialog
        ref={dialogRef}
        onClose={() => setActive(null)}
        onClick={(e) => e.target === e.currentTarget && dialogRef.current?.close()}
        aria-label={active ? `Zdjęcie: ${active.project.vehicle}` : "Zdjęcie"}
        className="m-auto max-h-[92dvh] max-w-[min(92vw,70rem)] bg-transparent p-0 backdrop:bg-black/85"
      >
        {active && activeImage ? (
          <figure className="relative">
            <CmsPicture
              image={activeImage}
              sizes="92vw"
              fit="contain"
              className="h-auto max-h-[85dvh] w-auto"
            />
            <figcaption className="bg-ink px-4 py-3 text-white">
              <span className="font-semibold">{active.project.vehicle}</span>
              <span className="text-fog"> · {active.project.title}</span>
              {active.project.images.length > 1 ? (
                <span className="text-fog">
                  {" "}
                  · zdjęcie {active.index + 1} z {active.project.images.length}
                </span>
              ) : null}
            </figcaption>
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              aria-label="Zamknij podgląd"
              autoFocus
              className="absolute top-3 right-3 grid size-11 place-items-center bg-ink/80 text-xl text-white hover:bg-red"
            >
              <IconClose />
            </button>
          </figure>
        ) : null}
      </dialog>
    </>
  );
}
