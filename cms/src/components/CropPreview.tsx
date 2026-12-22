"use client";

import { useDocumentInfo, useFormFields, useUploadEdits } from "@payloadcms/ui";
import { useEffect, useState } from "react";
import { CROP_FRAMES, focalPercent, objectPositionFor } from "./crop-frames";
import "./crop-preview.css";

type Focal = { x?: number | null; y?: number | null } | undefined;

function useImageSrc(savedUrl: string | undefined): string | null {
  const file = useFormFields(([fields]) => fields.file?.value);
  const [objectUrl, setObjectUrl] = useState<string | null>(null);
  useEffect(() => {
    if (typeof File === "undefined" || !(file instanceof File)) {
      setObjectUrl(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setObjectUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);
  return objectUrl ?? savedUrl ?? null;
}

export function CropPreview() {
  const { data } = useDocumentInfo();
  const { uploadEdits } = useUploadEdits();
  const src = useImageSrc(typeof data?.url === "string" ? data.url : undefined);

  const edited = uploadEdits?.focalPoint as Focal;
  const x = edited?.x ?? (data?.focalX as number | null | undefined);
  const y = edited?.y ?? (data?.focalY as number | null | undefined);
  const position = objectPositionFor(x, y);

  return (
    <section className="cp" aria-label="Podgląd kadrów zdjęcia">
      <h3 className="cp-title">Jak zdjęcie wypadnie na stronie</h3>
      <p className="cp-lead">
        Strona przycina zdjęcie do czterech kadrów. Przesuń punkt centralny (przycisk „Edytuj obraz”), a kadry poniżej zmienią
        się od razu.
      </p>
      {src ? (
        <div className="cp-grid">
          {CROP_FRAMES.map((frame) => (
            <figure key={frame.id} className="cp-cell">
              <div className="cp-frame" style={{ ["--cp-ratio" as string]: frame.ratio }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img className="cp-img" src={src} alt="" style={{ objectPosition: position }} />
                <span
                  className="cp-dot"
                  aria-hidden="true"
                  style={{ left: `${focalPercent(x)}%`, top: `${focalPercent(y)}%` }}
                />
              </div>
              <figcaption className="cp-caption">{frame.label}</figcaption>
            </figure>
          ))}
        </div>
      ) : (
        <p className="cp-empty">Wybierz zdjęcie, a tutaj zobaczysz, jak zostanie przycięte w każdym kadrze.</p>
      )}
    </section>
  );
}
