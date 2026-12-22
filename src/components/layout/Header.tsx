"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { NAV } from "@/data/site";
import { useCompanyData } from "@/components/company/CompanyDataProvider";
import { IconClose, IconMenu, IconPhone } from "@/components/icons";

export function Header() {
  const pathname = usePathname();
  const company = useCompanyData();
  const [openAt, setOpenAt] = useState<string | null>(null);
  const open = openAt === pathname;
  const setOpen = (next: boolean) => setOpenAt(next ? pathname : null);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpenAt(null);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  return (
    <header
      className={`fixed inset-x-0 top-[var(--bar-h,0px)] z-40 transition-[background-color,box-shadow] duration-300 ${
        scrolled || open ? "bg-ink/95 shadow-[0_1px_0_rgb(255_255_255/0.08)]" : "bg-linear-to-b from-ink/80 to-transparent"
      }`}
    >
      <div className="mx-auto flex h-18 max-w-7xl items-center justify-between gap-6 px-5 md:h-20 md:px-8">
        <Link href="/" className="shrink-0" aria-label="SHINE CAR 44, strona główna">
          <Image src="/zdjecia/logo.png" alt="" width={804} height={192} priority className="h-8 w-auto md:h-10" />
        </Link>

        <nav aria-label="Główna nawigacja" className="hidden lg:block">
          <ul className="flex items-center gap-1">
            {NAV.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={isActive(item.href) ? "page" : undefined}
                  className="relative px-3 py-2 text-[0.95rem] font-semibold text-mist transition-colors hover:text-white aria-[current=page]:text-white after:absolute after:inset-x-3 after:-bottom-0.5 after:h-0.5 after:origin-left after:scale-x-0 after:bg-red after:transition-transform after:duration-300 hover:after:scale-x-100 aria-[current=page]:after:scale-x-100"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex items-center gap-3">
          <a href={company.phoneHref} data-place="naglowek" className="btn btn-red hidden min-h-11 text-sm whitespace-nowrap sm:inline-flex">
            <IconPhone className="text-base" />
            {company.phone}
          </a>
          <button
            type="button"
            className="grid size-11 place-items-center text-2xl text-white lg:hidden"
            aria-expanded={open}
            aria-controls="menu-mobilne"
            aria-label={open ? "Zamknij menu" : "Otwórz menu"}
            onClick={() => setOpen(!open)}
          >
            {open ? <IconClose /> : <IconMenu />}
          </button>
        </div>
      </div>

      <nav
        id="menu-mobilne"
        aria-label="Menu mobilne"
        hidden={!open}
        className="h-[calc(100dvh-4.5rem-var(--bar-h,0px))] overflow-y-auto bg-ink px-5 pb-10 lg:hidden"
      >
        <ul className="border-t border-white/10">
          {NAV.map((item) => (
            <li key={item.href} className="border-b border-white/10">
              <Link
                href={item.href}
                aria-current={isActive(item.href) ? "page" : undefined}
                onClick={() => setOpen(false)}
                className="display flex items-center justify-between py-4 text-3xl text-white aria-[current=page]:text-red-hot"
              >
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
        <a href={company.phoneHref} className="btn btn-red mt-8 w-full">
          <IconPhone />
          Zadzwoń: {company.phone}
        </a>
      </nav>
    </header>
  );
}
