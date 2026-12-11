"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useCallback, useRef, useState } from "react";
import { track } from "@/lib/analytics";
import { PolisherMark } from "@/components/assistant/PolisherMark";

const AssistantPanel = dynamic(() => import("@/components/assistant/AssistantPanel"), { ssr: false });

export function AssistantLauncher() {
  const pathname = usePathname();
  const [openAt, setOpenAt] = useState<string | null>(null);
  const open = openAt === pathname;
  const [armed, setArmed] = useState(false);
  const launcherRef = useRef<HTMLButtonElement>(null);

  const close = useCallback(() => {
    setOpenAt(null);
    launcherRef.current?.focus();
  }, []);

  const toggle = () => {
    setArmed(true);
    if (!open) track("assistant_open");
    setOpenAt(open ? null : pathname);
  };

  return (
    <>
      <button
        ref={launcherRef}
        type="button"
        onClick={toggle}
        onPointerEnter={() => setArmed(true)}
        onFocus={() => setArmed(true)}
        aria-expanded={open}
        aria-controls="asystent"
        aria-label={open ? "Zamknij asystenta" : "Zapytaj asystenta, jaką usługę wybrać"}
        className={`polisher-launcher group fixed right-0 bottom-20 z-40 flex h-16 items-center gap-3 bg-ink pr-3 pl-2 text-white shadow-[0_10px_30px_rgb(0_0_0/0.45)] md:bottom-8 ${
          open ? "is-open" : ""
        }`}
      >
        <span className="block h-12 w-[5.6rem]">
          <PolisherMark spinning={open} />
        </span>
        <span className="hidden pr-2 text-left text-sm leading-tight font-semibold sm:block">
          Nie wiesz, co wybrać?
          <span className="block font-normal text-fog">Zapytaj asystenta</span>
        </span>
      </button>
      {armed ? <AssistantPanel open={open} onClose={close} /> : null}
    </>
  );
}
