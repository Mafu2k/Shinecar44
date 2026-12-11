"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import type { GalleryItem } from "@/content/gallery";
import { IconCheck, IconClose } from "@/components/icons";

export function GalleryGrid({ items }: { items: readonly GalleryItem[] }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [active, setActive] = useState<GalleryItem | null>(null);

  function open(item: GalleryItem) {
    setActive(item);
    dialogRef.current?.showModal();
  }

  return (
    <>
      <ul className="grid gap-x-6 gap-y-14 sm:grid-cols-2">
        {items.map((item, i) => (
          <li key={item.image} className={i % 2 ? "sm:mt-24" : ""}>
            <button
              type="button"
              onClick={() => open(item)}
              aria-label={`Powiększ zdjęcie: ${item.vehicle}`}
              className="sweep group block w-full overflow-hidden bg-steel"
            >
              <Image
                src={item.image}
                alt={`${item.vehicle} po usłudze: ${item.title.toLowerCase()}`}
                width={item.width}
                height={item.height}
                sizes="(min-width: 640px) 50vw, 100vw"
                className="h-auto w-full transition-transform duration-700 group-hover:scale-[1.02]"
              />
            </button>
            <h2 className="display mt-6 text-3xl">{item.vehicle}</h2>
            <p className="mt-1 text-fog">{item.title}</p>
            <ul className="mt-4 space-y-2">
              {item.services.map((s) => (
                <li key={s} className="flex gap-3 text-mist">
                  <IconCheck className="mt-1 shrink-0 text-red-hot" /> {s}
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>

      <dialog
        ref={dialogRef}
        onClose={() => setActive(null)}
        onClick={(e) => e.target === e.currentTarget && dialogRef.current?.close()}
        aria-label={active ? `Zdjęcie: ${active.vehicle}` : "Zdjęcie"}
        className="m-auto max-h-[92dvh] max-w-[min(92vw,70rem)] bg-transparent p-0 backdrop:bg-black/85"
      >
        {active ? (
          <figure className="relative">
            <Image
              src={active.image}
              alt={`${active.vehicle} po usłudze: ${active.title.toLowerCase()}`}
              width={active.width}
              height={active.height}
              sizes="92vw"
              className="h-auto max-h-[85dvh] w-auto object-contain"
            />
            <figcaption className="bg-ink px-4 py-3 text-white">
              <span className="font-semibold">{active.vehicle}</span>
              <span className="text-fog"> · {active.title}</span>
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
