"use client";

import { useDocumentInfo, useForm, useFormFields, useUploadEdits } from "@payloadcms/ui";
import { useEffect, useId, useRef, useState, type KeyboardEvent, type MouseEvent } from "react";
import { CROP_FRAMES, focalFromPoint, focalPercent, nudgeFocal, objectPositionFor, type FocalPoint } from "./crop-frames";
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

function PercentInput({
  label,
  value,
  onCommit,
}: {
  label: string;
  value: number;
  onCommit: (value: number) => void;
}) {
  const id = useId();
  const [text, setText] = useState(String(value));
  const [editing, setEditing] = useState(false);
  const shown = editing ? text : String(value);
  return (
    <div className="cp-number">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        type="number"
        inputMode="numeric"
        min={0}
        max={100}
        step={1}
        value={shown}
        onFocus={() => {
          setText(String(value));
          setEditing(true);
        }}
        onBlur={() => setEditing(false)}
        onChange={(event) => {
          setText(event.target.value);
          const next = Number(event.target.value);
          if (event.target.value.trim() !== "" && Number.isFinite(next)) onCommit(focalPercent(Math.round(next)));
        }}
      />
    </div>
  );
}

export function CropPreview() {
  const { data } = useDocumentInfo();
  const { uploadEdits, updateUploadEdits } = useUploadEdits();
  const { setModified } = useForm();
  const src = useImageSrc(typeof data?.url === "string" ? data.url : undefined);
  const picture = useRef<HTMLImageElement>(null);
  const helpId = useId();

  const edited = uploadEdits?.focalPoint as Focal;
  const focal: FocalPoint = {
    x: focalPercent(edited?.x ?? (data?.focalX as number | null | undefined)),
    y: focalPercent(edited?.y ?? (data?.focalY as number | null | undefined)),
  };
  const position = objectPositionFor(focal.x, focal.y);

  const setFocal = (next: FocalPoint) => {
    updateUploadEdits({ focalPoint: next });
    setModified(true);
  };
  const onTap = (event: MouseEvent<HTMLDivElement>) => {
    const rect = picture.current?.getBoundingClientRect();
    if (rect) setFocal(focalFromPoint(event.clientX, event.clientY, rect));
  };
  const onKey = (event: KeyboardEvent<HTMLDivElement>) => {
    const next = nudgeFocal(focal, event.key, event.shiftKey);
    if (!next) return;
    event.preventDefault();
    setFocal(next);
  };

  return (
    <section className="cp" aria-label="Podgląd kadrów zdjęcia">
      <h3 className="cp-title">Jak zdjęcie wypadnie na stronie</h3>
      <p className="cp-lead">
        Strona przycina zdjęcie do czterech kadrów. Stuknij w zdjęcie w najważniejszym miejscu, np. na przodzie auta. To punkt
        ostrości: kadry poniżej zmienią się od razu, a zmiana zapisze się po kliknięciu „Zapisz”.
      </p>
      {src ? (
        <>
          <div className="cp-pick">
            <div
              className="cp-pick-area"
              role="group"
              tabIndex={0}
              aria-label={`Punkt ostrości: ${focal.x}% od lewej, ${focal.y}% od góry`}
              aria-describedby={helpId}
              onClick={onTap}
              onKeyDown={onKey}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img ref={picture} className="cp-pick-img" src={src} alt="" draggable={false} />
              <span
                className="cp-pick-mark"
                aria-hidden="true"
                style={{ left: `${focal.x}%`, top: `${focal.y}%` }}
              />
            </div>
            <p id={helpId} className="cp-help">
              Punkt przesuniesz też strzałkami na klawiaturze (z klawiszem Shift szybciej) albo wpisując wartości poniżej.
            </p>
            <div className="cp-numbers">
              <PercentInput label="Od lewej (%)" value={focal.x} onCommit={(x) => setFocal({ ...focal, x })} />
              <PercentInput label="Od góry (%)" value={focal.y} onCommit={(y) => setFocal({ ...focal, y })} />
            </div>
          </div>
          <div className="cp-grid">
            {CROP_FRAMES.map((frame) => (
              <figure key={frame.id} className="cp-cell">
                <div className="cp-frame" style={{ ["--cp-ratio" as string]: frame.ratio }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img className="cp-img" src={src} alt="" style={{ objectPosition: position }} />
                  <span className="cp-dot" aria-hidden="true" style={{ left: `${focal.x}%`, top: `${focal.y}%` }} />
                </div>
                <figcaption className="cp-caption">{frame.label}</figcaption>
              </figure>
            ))}
          </div>
        </>
      ) : (
        <p className="cp-empty">Wybierz zdjęcie, a tutaj zobaczysz, jak zostanie przycięte w każdym kadrze.</p>
      )}
    </section>
  );
}
