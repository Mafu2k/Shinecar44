"use client";

import { Button, useFormFields } from "@payloadcms/ui";
import { Archivo } from "next/font/google";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import "./bar-animations.css";
import "./bar-preview.css";

const archivo = Archivo({
  subsets: ["latin", "latin-ext"],
  axes: ["wdth"],
  style: ["normal", "italic"],
  variable: "--font-archivo",
  display: "swap",
});

type Kolor = "czerwony" | "czarny" | "bialy" | "grafit";
type Animacja = "przewijanie" | "przenikanie" | "wjazd" | "pulsowanie" | "brak";
type Tempo = "wolne" | "normalne" | "szybkie";
type Ikona = "brak" | "procent" | "prezent" | "zegar" | "telefon";
type Rodzaj = "brak" | "podstrona" | "oferta" | "telefon" | "adres";

type BarValues = {
  tekst: string;
  kolor: Kolor;
  animacja: Animacja;
  tempo: Tempo;
  ikona: Ikona;
  rodzaj: Rodzaj;
  zamykany: boolean;
  odliczanie: boolean;
  koniec: string | null;
};

const PHONE_WIDTH = 375;
const DESKTOP_WIDTH = 1280;
const GAP = 24;
const MIN_SIDE_BY_SIDE_DESKTOP = 440;
const MIN_DESKTOP_SCALE = 0.4;

function formatCountdown(ms: number): string {
  if (!(ms > 0)) return "";
  const minutes = Math.floor(ms / 60_000);
  const days = Math.floor(minutes / 1440);
  const hours = Math.floor((minutes % 1440) / 60);
  const mins = minutes % 60;
  if (days > 0) return `${days} ${days === 1 ? "dzień" : "dni"} ${hours} h`;
  if (hours > 0) return `${hours} h ${mins} min`;
  return `${Math.max(mins, 1)} min`;
}

function useValue<T>(path: string, fallback: T): T {
  return useFormFields(([fields]) => {
    const value = fields[path]?.value;
    return value === undefined || value === null || value === "" ? fallback : (value as T);
  });
}

function useNow(intervalMs: number): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), intervalMs);
    return () => window.clearInterval(id);
  }, [intervalMs]);
  return now;
}

function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return reduced;
}

const ICON_PATHS: Record<Exclude<Ikona, "brak">, ReactNode> = {
  procent: (
    <>
      <path d="M18.5 5.5l-13 13" />
      <circle cx="7" cy="7" r="2.5" />
      <circle cx="17" cy="17" r="2.5" />
    </>
  ),
  prezent: (
    <>
      <path d="M3.5 8.5h17v4h-17z" />
      <path d="M5 12.5v8h14v-8" />
      <path d="M12 8.5v12" />
      <path d="M12 8.5S11 4 8.3 4a2.2 2.2 0 0 0 0 4.5M12 8.5S13 4 15.7 4a2.2 2.2 0 0 1 0 4.5" />
    </>
  ),
  zegar: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </>
  ),
  telefon: (
    <path d="M5 4h3.5l1.8 4.4-2.3 1.4a11 11 0 0 0 6.2 6.2l1.4-2.3L20 15.5V19a1.5 1.5 0 0 1-1.6 1.5C10.6 20 4 13.4 3.5 5.6A1.5 1.5 0 0 1 5 4z" />
  ),
};

function Svg({ className, children }: { className: string; children: ReactNode }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  );
}

type BarProps = {
  values: BarValues;
  countdown: string;
  paused: boolean;
  reducedMotion: boolean;
  onClose: () => void;
  textRef?: React.Ref<HTMLSpanElement>;
};

function Bar({ values, countdown, paused, reducedMotion, onClose, textRef }: BarProps) {
  const animated = values.animacja !== "brak" && !reducedMotion;
  const marquee = animated && values.animacja === "przewijanie";
  const className = [
    "bar",
    `bar-kolor-${values.kolor}`,
    animated ? `bar-anim-${values.animacja}` : "",
    marquee ? `bar-speed-${values.tempo}` : "",
    values.zamykany ? "bar-closable" : "",
    paused ? "bar-paused" : "",
  ]
    .filter(Boolean)
    .join(" ");

  const empty = values.tekst.trim() === "";
  const content = (copy: boolean) => (
    <span className="bar-content">
      <span className="bar-text" ref={copy ? undefined : textRef}>
        {values.ikona !== "brak" ? <Svg className="bar-icon">{ICON_PATHS[values.ikona]}</Svg> : null}
        {empty ? <span className="bp-placeholder">Tu pojawi się tekst ogłoszenia</span> : values.tekst}
        {values.rodzaj !== "brak" ? (
          <>
            {" "}
            <span className="bar-link">
              {values.rodzaj === "telefon" ? "Zadzwoń" : "Sprawdź"}
              <Svg className="bar-arrow">
                <path d="M4 12h15" />
                <path d="M13.5 6l6 6-6 6" />
              </Svg>
            </span>
          </>
        ) : null}
      </span>
      {countdown ? (
        <span className="bar-countdown">
          <span className="bar-countdown-label">Do końca: </span>
          <span className="bar-czas">{countdown}</span>
        </span>
      ) : null}
    </span>
  );

  return (
    <div className={className}>
      <div className="bar-viewport">
        <div className="bar-track">
          <div className="bar-group">{content(false)}</div>
          {marquee ? (
            <div className="bar-group" aria-hidden="true">
              {content(true)}
            </div>
          ) : null}
        </div>
      </div>
      {values.zamykany ? (
        <button type="button" className="bar-close" aria-label="Zamknij ogłoszenie (podgląd)" onClick={onClose}>
          <Svg className="">
            <path d="M6 6l12 12M18 6L6 18" />
          </Svg>
        </button>
      ) : null}
    </div>
  );
}

const NAV = ["Usługi", "Cennik", "Realizacje", "Voucher", "O nas", "Kontakt", "Sklep"];

function PageTop({ device, bar }: { device: "telefon" | "komputer"; bar: ReactNode }) {
  return (
    <div className={`bp-page bp-page--${device}`}>
      {bar}
      <div className="bp-header">
        <span className="bp-wordmark">SHINE CAR 44</span>
        {device === "komputer" ? (
          <>
            <span className="bp-nav">
              {NAV.map((item) => (
                <span key={item}>{item}</span>
              ))}
            </span>
            <span className="bp-cta">Zadzwoń</span>
          </>
        ) : (
          <span className="bp-burger" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
        )}
      </div>
      <div className="bp-hero" aria-hidden="true">
        <span className="bp-light" />
      </div>
    </div>
  );
}

type FrameProps = {
  label: string;
  detail: string;
  width: number;
  scale: number;
  maxWidth: number;
  device: "telefon" | "komputer";
  height: number;
  closed: boolean;
  children: ReactNode;
};

function Frame({ label, detail, width, scale, maxWidth, device, height, closed, children }: FrameProps) {
  const scaledWidth = width * scale;
  const scrollable = scaledWidth > maxWidth + 1;
  const scroller = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = scroller.current;
    if (el && scrollable) el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2;
  }, [scrollable, scaledWidth]);

  return (
    <figure className={`bp-frame bp-frame--${device}`} style={{ width: Math.min(scaledWidth, maxWidth) }}>
      <div className="bp-window">
        <div
          ref={scroller}
          className="bp-scroll"
          tabIndex={scrollable ? 0 : undefined}
          aria-label={scrollable ? `${label}: przewiń w bok, aby zobaczyć cały ekran` : undefined}
          role={scrollable ? "region" : undefined}
        >
          <div className="bp-screen" style={{ width: scaledWidth, height: height * scale }}>
            <div className="bp-scaler" style={{ width, transform: `scale(${scale})` }}>
              {children}
            </div>
          </div>
        </div>
        {closed ? <p className="bp-closed">Klient zamknął pasek. Zobaczy go znowu, gdy zmienisz treść.</p> : null}
      </div>
      <figcaption className="bp-caption">
        <span>{label}</span>
        <span className="bp-caption-detail">{scrollable ? `${detail}, przesuń w bok` : detail}</span>
      </figcaption>
    </figure>
  );
}

const PAGE_HEIGHT = { telefon: 40 + 72 + 48, komputer: 40 + 80 + 120 };

export function BarPreview() {
  const values: BarValues = {
    tekst: useValue("tekst", ""),
    kolor: useValue<Kolor>("kolor", "czerwony"),
    animacja: useValue<Animacja>("animacja", "przewijanie"),
    tempo: useValue<Tempo>("tempo", "normalne"),
    ikona: useValue<Ikona>("ikona", "brak"),
    rodzaj: useValue<Rodzaj>("link.rodzaj", "brak"),
    zamykany: useValue("zamykany", true),
    odliczanie: useValue("odliczanie", false),
    koniec: useValue<string | null>("do", null),
  };

  const [run, setRun] = useState(0);
  const [paused, setPaused] = useState(false);
  const [closed, setClosed] = useState<{ telefon: boolean; komputer: boolean }>({ telefon: false, komputer: false });
  const reducedMotion = useReducedMotion();
  const now = useNow(30_000);

  const stageRef = useRef<HTMLDivElement>(null);
  const [stageWidth, setStageWidth] = useState(0);
  useLayoutEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => setStageWidth(entry?.contentRect.width ?? 0));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const sideBySide = stageWidth >= PHONE_WIDTH + GAP + MIN_SIDE_BY_SIDE_DESKTOP;
  const phoneScale = sideBySide ? 1 : Math.min(1, stageWidth / PHONE_WIDTH || 1);
  const desktopSpace = sideBySide ? stageWidth - PHONE_WIDTH - GAP : stageWidth;
  const desktopScale = Math.max(desktopSpace / DESKTOP_WIDTH, MIN_DESKTOP_SCALE);

  const end = values.koniec ? new Date(values.koniec).getTime() : NaN;
  const remaining = Number.isNaN(end) ? 0 : end - now;
  const countdown = values.odliczanie ? formatCountdown(remaining) : "";
  const ended = !Number.isNaN(end) && remaining <= 0;

  const phoneText = useRef<HTMLSpanElement>(null);
  const [fit, setFit] = useState<"jedna" | "dwie" | "za-dlugi">("jedna");
  const marquee = values.animacja === "przewijanie" && !reducedMotion;
  const [fontsReady, setFontsReady] = useState(false);
  useEffect(() => {
    let alive = true;
    void document.fonts.ready.then(() => alive && setFontsReady(true));
    return () => {
      alive = false;
    };
  }, []);
  useLayoutEffect(() => {
    const el = phoneText.current;
    if (!el || marquee) return setFit("jedna");
    if (el.scrollHeight > el.clientHeight + 1) setFit("za-dlugi");
    else setFit(el.clientHeight > 24 ? "dwie" : "jedna");
  }, [values.tekst, values.ikona, values.rodzaj, countdown, values.zamykany, marquee, run, stageWidth, fontsReady]);

  const replay = () => {
    setClosed({ telefon: false, komputer: false });
    setPaused(false);
    setRun((n) => n + 1);
  };

  const bar = (device: "telefon" | "komputer") => (
    <Bar
      key={`${device}-${run}-${values.animacja}-${values.kolor}`}
      values={values}
      countdown={countdown}
      paused={paused}
      reducedMotion={reducedMotion}
      onClose={() => setClosed((c) => ({ ...c, [device]: true }))}
      textRef={device === "telefon" ? phoneText : undefined}
    />
  );

  const notes: string[] = [];
  if (reducedMotion) notes.push("Ten komputer ma wyłączone animacje, więc podgląd pokazuje pasek bez ruchu.");
  if (fit === "za-dlugi")
    notes.push("Na telefonie tekst się nie mieści i zostanie ucięty. Skróć go albo wybierz przewijanie.");
  else if (fit === "dwie") notes.push("Na telefonie tekst zajmie dwie linie.");
  if (values.odliczanie && !values.koniec) notes.push("Odliczanie pojawi się po ustawieniu daty „Widoczny do”.");
  if (ended) notes.push("Data „Widoczny do” już minęła, więc pasek nie pokaże się na stronie.");

  const animated = values.animacja !== "brak" && !reducedMotion;

  return (
    <section className={`bp ${archivo.variable}`} aria-label="Podgląd paska">
      <div className="bp-head">
        <div>
          <h3 className="bp-title">Podgląd paska</h3>
          <p className="bp-lead">Tak pasek wygląda u góry strony. Zmienia się na bieżąco, gdy edytujesz pola poniżej.</p>
        </div>
        <div className="bp-actions">
          <Button buttonStyle="secondary" size="small" margin={false} onClick={replay}>
            Odtwórz ponownie
          </Button>
          {animated ? (
            <Button
              buttonStyle="subtle"
              size="small"
              margin={false}
              onClick={() => setPaused((p) => !p)}
              extraButtonProps={{ "aria-pressed": paused }}
            >
              {paused ? "Wznów ruch" : "Zatrzymaj ruch"}
            </Button>
          ) : null}
        </div>
      </div>

      <div ref={stageRef} className={`bp-stage${sideBySide ? " bp-stage--row" : ""}`}>
        {stageWidth > 0 ? (
          <>
            <Frame
              label="Telefon"
              detail={phoneScale < 1 ? "375 px, pomniejszony" : "375 px"}
              width={PHONE_WIDTH}
              scale={phoneScale}
              maxWidth={stageWidth}
              device="telefon"
              height={PAGE_HEIGHT.telefon}
              closed={closed.telefon}
            >
              <PageTop device="telefon" bar={closed.telefon ? null : bar("telefon")} />
            </Frame>
            <Frame
              label="Komputer"
              detail={`1280 px, pomniejszony do ${Math.round(desktopScale * 100)}%`}
              width={DESKTOP_WIDTH}
              scale={desktopScale}
              maxWidth={desktopSpace}
              device="komputer"
              height={PAGE_HEIGHT.komputer}
              closed={closed.komputer}
            >
              <PageTop device="komputer" bar={closed.komputer ? null : bar("komputer")} />
            </Frame>
          </>
        ) : null}
      </div>

      {notes.length ? (
        <ul className="bp-notes">
          {notes.map((note) => (
            <li key={note}>{note}</li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
