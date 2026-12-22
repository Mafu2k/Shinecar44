"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type MouseEvent,
  type ReactNode,
} from "react";
import { BAR_BOOT_STYLE_ID, BAR_REGION_ID, BAR_TIME_CLASS } from "@/components/bars/boot-script";
import { useCompanyData } from "@/components/company/CompanyDataProvider";
import { companyHref } from "@/content/company";
import { browserStorage, pruneDismissed, readDismissedKeys, rememberDismissed } from "@/components/bars/dismissed";
import { barDwellMs, dismissKey, formatCountdown, matchesPath, type Bar, type BarIcon } from "@/lib/cms/bar-view";
import { isWithinWindow } from "@/lib/cms/schedule";

const ICON_PATHS: Record<Exclude<BarIcon, "brak">, ReactNode> = {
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

function Svg({ className, children }: { className?: string; children: ReactNode }) {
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

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

function subscribeReducedMotion(onChange: () => void) {
  const query = window.matchMedia(REDUCED_MOTION);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

function useReducedMotion(): boolean {
  return useSyncExternalStore(
    subscribeReducedMotion,
    () => window.matchMedia(REDUCED_MOTION).matches,
    () => false,
  );
}

const dismissListeners = new Set<() => void>();
const dismissedInMemory = new Set<string>();

function subscribeDismissed(onChange: () => void) {
  dismissListeners.add(onChange);
  window.addEventListener("storage", onChange);
  return () => {
    dismissListeners.delete(onChange);
    window.removeEventListener("storage", onChange);
  };
}

function dismissedSnapshot(): string {
  const keys = new Set([...readDismissedKeys(browserStorage()), ...dismissedInMemory]);
  return `1|${[...keys].sort().join(" ")}`;
}

function dismiss(key: string) {
  if (!rememberDismissed(browserStorage(), key)) dismissedInMemory.add(key);
  dismissListeners.forEach((listener) => listener());
}

function useNow(bars: Bar[]): number | null {
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = window.setTimeout(tick, 0);
    const id = window.setInterval(tick, 30_000);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(id);
    };
  }, []);

  useEffect(() => {
    if (now === null) return;
    const edges = bars
      .flatMap((bar) => [bar.startsAt, bar.endsAt])
      .map((iso) => (iso === null ? NaN : Date.parse(iso)))
      .filter((edge) => edge >= now);
    if (edges.length === 0) return;
    const delay = Math.min(Math.min(...edges) - Date.now() + 1, 2 ** 31 - 1);
    const id = window.setTimeout(() => setNow(Date.now()), Math.max(delay, 0));
    return () => window.clearTimeout(id);
  }, [bars, now]);

  return now;
}

const control =
  "absolute inset-y-0 z-10 grid cursor-pointer place-items-center p-0 text-inherit focus-visible:rounded-none focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-current [&>svg]:size-4";
const fadeFromLeft = "bg-[linear-gradient(270deg,transparent,var(--bar-bg)_10px)]";

type Control = "pauza" | "poprzedni" | "nastepny" | "zamknij";

function BarLink({ href: target, copy }: { href: string; copy: boolean }) {
  const href = companyHref(target, useCompanyData().phoneHref);
  const label = href.startsWith("tel:") ? "Zadzwoń" : "Sprawdź";
  const arrow = (
    <Svg className="bar-arrow">
      <path d="M4 12h15" />
      <path d="M13.5 6l6 6-6 6" />
    </Svg>
  );
  const common = { className: "bar-link", tabIndex: copy ? -1 : undefined, "data-place": "pasek" };
  return href.startsWith("/") ? (
    <Link href={href} {...common}>
      {label}
      {arrow}
    </Link>
  ) : (
    <a href={href} {...common}>
      {label}
      {arrow}
    </a>
  );
}

function BarContent({ bar, countdown, copy }: { bar: Bar; countdown: string; copy: boolean }) {
  return (
    <span className="bar-content">
      <span className="bar-text">
        {bar.icon !== "brak" ? <Svg className="bar-icon">{ICON_PATHS[bar.icon]}</Svg> : null}
        {bar.text}
        {bar.href ? (
          <>
            {" "}
            <BarLink href={bar.href} copy={copy} />
          </>
        ) : null}
      </span>
      {bar.countdown ? (
        <span className="bar-countdown">
          <span className="bar-countdown-label">Do końca: </span>
          <span className={BAR_TIME_CLASS}>{countdown}</span>
        </span>
      ) : null}
    </span>
  );
}

const isoToMs = (iso: string | null) => (iso === null ? undefined : String(Date.parse(iso)));

type BarViewProps = {
  bar: Bar;
  current: boolean;
  countdown: string;
  reducedMotion: boolean;
  rotates: boolean;
  paused: boolean;
  onPause: () => void;
  onStep: (step: -1 | 1) => void;
  onClose: (event: MouseEvent) => void;
};

function BarView({ bar, current, countdown, reducedMotion, rotates, paused, onPause, onStep, onClose }: BarViewProps) {
  const animated = bar.animation !== "brak" && !reducedMotion;
  const marquee = animated && bar.animation === "przewijanie";
  const moving = bar.animation !== "brak" || rotates;

  const className = [
    "bar",
    `bar-kolor-${bar.color}`,
    animated ? `bar-anim-${bar.animation}` : "",
    marquee ? `bar-speed-${bar.speed}` : "",
    bar.dismissible ? "bar-closable" : "",
    paused && moving ? "bar-paused" : "",
  ]
    .filter(Boolean)
    .join(" ");

  const leftPad = [moving ? "motion-safe:pl-10" : "", rotates ? "motion-reduce:pl-8" : ""];
  const rightPad = bar.dismissible
    ? [rotates ? "motion-reduce:pr-18!" : ""]
    : [moving ? "motion-safe:pr-10" : "", rotates ? "motion-reduce:pr-8" : ""];
  const viewportClass = ["bar-viewport", ...leftPad, ...rightPad].filter(Boolean).join(" ");

  return (
    <div
      className={className}
      data-biezacy={current ? "" : undefined}
      data-klucz={dismissKey(bar)}
      data-od={isoToMs(bar.startsAt)}
      data-do={isoToMs(bar.endsAt)}
      data-odliczanie={bar.countdown ? "1" : undefined}
    >
      {moving ? (
        <button
          type="button"
          data-sterowanie="pauza"
          className={`${control} left-0 w-10 motion-reduce:hidden ${marquee ? fadeFromLeft : ""}`}
          aria-label="Wstrzymaj animację"
          aria-pressed={paused}
          onClick={onPause}
        >
          {paused ? (
            <Svg>
              <path d="M8 5.5v13l10.5-6.5z" />
            </Svg>
          ) : (
            <Svg>
              <path d="M9 5.5v13M15 5.5v13" />
            </Svg>
          )}
        </button>
      ) : null}

      {rotates ? (
        <button
          type="button"
          data-sterowanie="poprzedni"
          className={`${control} left-0 w-8 motion-safe:hidden`}
          aria-label="Poprzednie ogłoszenie"
          onClick={() => onStep(-1)}
        >
          <Svg>
            <path d="M14.5 6l-6 6 6 6" />
          </Svg>
        </button>
      ) : null}

      <div className={viewportClass}>
        <div className="bar-track">
          <div className="bar-group">
            <BarContent bar={bar} countdown={countdown} copy={false} />
          </div>
          {marquee ? (
            <div className="bar-group" aria-hidden="true">
              <BarContent bar={bar} countdown={countdown} copy />
            </div>
          ) : null}
        </div>
      </div>

      {rotates ? (
        <button
          type="button"
          data-sterowanie="nastepny"
          className={`${control} ${bar.dismissible ? "right-10" : "right-0"} w-8 motion-safe:hidden`}
          aria-label="Następne ogłoszenie"
          onClick={() => onStep(1)}
        >
          <Svg>
            <path d="M9.5 6l6 6-6 6" />
          </Svg>
        </button>
      ) : null}

      {bar.dismissible ? (
        <button
          type="button"
          data-sterowanie="zamknij"
          className="bar-close"
          aria-label="Zamknij ogłoszenie"
          onClick={onClose}
        >
          <Svg>
            <path d="M6 6l12 12M18 6L6 18" />
          </Svg>
        </button>
      ) : null}
    </div>
  );
}

type BarRotatorProps = {
  bars: Bar[];
};

export function BarRotator({ bars }: BarRotatorProps) {
  const pathname = usePathname();
  const candidates = useMemo(() => bars.filter((bar) => matchesPath(bar.paths, pathname)), [bars, pathname]);
  const now = useNow(candidates);
  const reducedMotion = useReducedMotion();
  const snapshot = useSyncExternalStore(subscribeDismissed, dismissedSnapshot, () => "0|");
  const fromBrowser = snapshot.startsWith("1|");
  const dismissed = new Set(snapshot.slice(2).split(" "));

  const at = now === null ? null : new Date(now);
  const visible = candidates.filter(
    (bar) => (at === null || isWithinWindow(bar.startsAt, bar.endsAt, at)) && !dismissed.has(dismissKey(bar)),
  );

  const [index, setIndex] = useState(0);
  const [userPaused, setUserPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const regionRef = useRef<HTMLDivElement>(null);
  const focusAfterChange = useRef<Control | null>(null);

  const count = visible.length;
  const current = count > 0 ? visible[index % count]! : null;
  const rotates = count > 1;
  const ready = now !== null && fromBrowser;

  useLayoutEffect(() => {
    if (ready) document.getElementById(BAR_BOOT_STYLE_ID)?.remove();
  }, [ready]);

  useLayoutEffect(() => {
    const wanted = focusAfterChange.current;
    if (!wanted) return;
    focusAfterChange.current = null;
    const bar = regionRef.current?.querySelector<HTMLElement>(".bar[data-biezacy]");
    const shown = (el: HTMLElement) => el.offsetParent !== null && el.tabIndex >= 0;
    const same = bar?.querySelector<HTMLElement>(`[data-sterowanie="${wanted}"]`);
    const target =
      same && shown(same) ? same : [...(bar?.querySelectorAll<HTMLElement>("button, a[href]") ?? [])].find(shown);
    (target ?? regionRef.current)?.focus();
  }, [current?.id, index]);

  useEffect(() => {
    pruneDismissed(browserStorage(), bars);
  }, [bars]);

  const dwell = current ? barDwellMs(current, reducedMotion) : 0;
  const running = rotates && !reducedMotion && !userPaused && !hovered;
  const elapsed = useRef(0);
  useEffect(() => {
    elapsed.current = 0;
  }, [index, current?.id]);
  useEffect(() => {
    if (!running) return;
    const step = 250;
    const id = window.setInterval(() => {
      if (document.hidden || regionRef.current?.matches(":focus-within")) return;
      elapsed.current += step;
      if (elapsed.current >= dwell) {
        elapsed.current = 0;
        setIndex((i) => (i + 1) % count);
      }
    }, step);
    return () => window.clearInterval(id);
  }, [running, dwell, count]);

  if (!current) return null;

  const step = (by: -1 | 1) => {
    focusAfterChange.current = by === 1 ? "nastepny" : "poprzedni";
    setIndex((((index + by) % count) + count) % count);
  };

  const close = (event: MouseEvent) => {
    const keyboard = event.detail === 0;
    dismiss(dismissKey(current));
    if (!keyboard) return;
    if (count > 1) focusAfterChange.current = "zamknij";
    else document.querySelector<HTMLElement>("header a[href]")?.focus();
  };

  return (
    <div
      ref={regionRef}
      id={BAR_REGION_ID}
      role="region"
      aria-label="Ogłoszenia"
      className="fixed inset-x-0 top-0 z-40 h-[var(--bar-h,0px)] overflow-hidden"
      onPointerEnter={(e) => e.pointerType === "mouse" && setHovered(true)}
      onPointerLeave={() => setHovered(false)}
    >
      {candidates.map((bar) => (
        <BarView
          key={bar.id}
          bar={bar}
          current={bar === current}
          countdown={bar.countdown && bar.endsAt && now !== null ? formatCountdown(Date.parse(bar.endsAt) - now) : ""}
          reducedMotion={reducedMotion}
          rotates={rotates}
          paused={userPaused}
          onPause={() => setUserPaused((p) => !p)}
          onStep={step}
          onClose={close}
        />
      ))}
    </div>
  );
}
