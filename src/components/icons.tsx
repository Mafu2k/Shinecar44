import type { ReactNode, SVGProps } from "react";
import type { CategoryId } from "@/data/services";

type IconProps = SVGProps<SVGSVGElement> & { title?: string };

function Icon({ children, title, ...props }: IconProps & { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      width="1em"
      height="1em"
      aria-hidden={title ? undefined : true}
      role={title ? "img" : undefined}
      {...props}
    >
      {title ? <title>{title}</title> : null}
      {children}
    </svg>
  );
}

export const IconInterior = (p: IconProps) => (
  <Icon {...p}>
    <rect x="6.5" y="3" width="5" height="9" rx="2.2" />
    <path d="M6.5 12h8a3 3 0 0 1 3 3v1H9.5a3 3 0 0 1-3-3v-1z" />
    <path d="M16.5 16v4" />
  </Icon>
);

export const IconDrop = (p: IconProps) => (
  <Icon {...p}>
    <path d="M12 3.5s6 6.3 6 10.3a6 6 0 0 1-12 0C6 9.8 12 3.5 12 3.5z" />
    <path d="M9.5 13.8a2.5 2.5 0 0 0 2.3 2.5" />
  </Icon>
);

export const IconPolisher = (p: IconProps) => (
  <Icon {...p}>
    <circle cx="9" cy="15" r="5.5" />
    <circle cx="9" cy="15" r="1.6" />
    <path d="M12.9 11.1l2.6-2.6" />
    <path d="M14.8 6.8l2.4 2.4 1.7-1.7a1.7 1.7 0 0 0-2.4-2.4z" />
  </Icon>
);

export const IconShield = (p: IconProps) => (
  <Icon {...p}>
    <path d="M12 3l7 2.5v5.5c0 4.5-3 7.7-7 9-4-1.3-7-4.5-7-9V5.5L12 3z" />
    <path d="M12 8.5s2.3 2.4 2.3 4.1a2.3 2.3 0 0 1-4.6 0C9.7 10.9 12 8.5 12 8.5z" />
  </Icon>
);

export const IconFilm = (p: IconProps) => (
  <Icon {...p}>
    <ellipse cx="8.5" cy="7" rx="4.5" ry="2.3" />
    <path d="M4 7v8.5C4 17 6 18 8.5 18s4.5-1 4.5-2.5V7" />
    <path d="M13 9.5l6 2.5v6l-6-2.5z" />
  </Icon>
);

export const IconBox = (p: IconProps) => (
  <Icon {...p}>
    <path d="M21 8.5v7l-9 5-9-5v-7l9-5 9 5z" />
    <path d="M3 8.5l9 5 9-5" />
    <path d="M12 13.5v7" />
  </Icon>
);

export const CATEGORY_ICON: Record<CategoryId, (p: IconProps) => ReactNode> = {
  zestawy: IconBox,
  wnetrze: IconInterior,
  zewnatrz: IconDrop,
  polerowanie: IconPolisher,
  ochrona: IconShield,
  folia: IconFilm,
};

export const IconPhone = (p: IconProps) => (
  <Icon {...p}>
    <path d="M5 4h3.5l1.8 4.4-2.3 1.4a11 11 0 0 0 6.2 6.2l1.4-2.3L20 15.5V19a1.5 1.5 0 0 1-1.6 1.5C10.6 20 4 13.4 3.5 5.6A1.5 1.5 0 0 1 5 4z" />
  </Icon>
);

export const IconMail = (p: IconProps) => (
  <Icon {...p}>
    <rect x="3" y="5" width="18" height="14" rx="2" />
    <path d="M3.5 6.5l8.5 6.5 8.5-6.5" />
  </Icon>
);

export const IconPin = (p: IconProps) => (
  <Icon {...p}>
    <path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z" />
    <circle cx="12" cy="9.5" r="2.5" />
  </Icon>
);

export const IconClock = (p: IconProps) => (
  <Icon {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v5l3.5 2" />
  </Icon>
);

export const IconArrow = (p: IconProps) => (
  <Icon {...p}>
    <path d="M4 12h15" />
    <path d="M13.5 6l6 6-6 6" />
  </Icon>
);

export const IconCheck = (p: IconProps) => (
  <Icon {...p}>
    <path d="M4.5 12.5l4.5 4.5 10.5-10.5" />
  </Icon>
);

export const IconClose = (p: IconProps) => (
  <Icon {...p}>
    <path d="M6 6l12 12M18 6L6 18" />
  </Icon>
);

export const IconMenu = (p: IconProps) => (
  <Icon {...p}>
    <path d="M4 7h16M4 12h16M4 17h10" />
  </Icon>
);

export const IconLock = (p: IconProps) => (
  <Icon {...p}>
    <rect x="5" y="10.5" width="14" height="10" rx="2" />
    <path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" />
  </Icon>
);

export const IconGift = (p: IconProps) => (
  <Icon {...p}>
    <rect x="3.5" y="9" width="17" height="11.5" rx="1.5" />
    <path d="M3.5 13h17M12 9v11.5" />
    <path d="M12 9S10.5 4 8 4.6C6.2 5 6.6 8.2 12 9zM12 9s1.5-5 4-4.4c1.8.4 1.4 3.6-4 4.4z" />
  </Icon>
);

export const IconStar = (p: IconProps) => (
  <Icon {...p} fill="currentColor" stroke="none">
    <path d="M12 2.8l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2l-5.7 3.1 1.2-6.4-4.7-4.4 6.4-.8z" />
  </Icon>
);

export const IconChevron = (p: IconProps) => (
  <Icon {...p}>
    <path d="M6 9l6 6 6-6" />
  </Icon>
);

export const IconSend = (p: IconProps) => (
  <Icon {...p}>
    <path d="M4 12l16-8-6 16-2.5-6.5z" />
    <path d="M11.5 13.5L20 4" />
  </Icon>
);

export const IconBag = (p: IconProps) => (
  <Icon {...p}>
    <path d="M5 8h14l-1.2 12H6.2z" />
    <path d="M9 8V6.5a3 3 0 0 1 6 0V8" />
  </Icon>
);

export const IconFacebook = (p: IconProps) => (
  <Icon {...p}>
    <path d="M14.5 8H17V4.5h-2.5A4 4 0 0 0 10.5 8.5V11H8v3.5h2.5V21H14v-6.5h2.6L17 11h-3V8.9c0-.5.4-.9.9-.9z" />
  </Icon>
);

export const IconInstagram = (p: IconProps) => (
  <Icon {...p}>
    <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
    <circle cx="12" cy="12" r="4" />
    <path d="M17.2 6.8h.01" />
  </Icon>
);

export const IconTiktok = (p: IconProps) => (
  <Icon {...p}>
    <path d="M14 3.5v11.2a3.8 3.8 0 1 1-3.8-3.8" />
    <path d="M14 3.5c.4 2.6 2.3 4.4 5 4.6" />
  </Icon>
);

export const IconGoogle = (p: IconProps) => (
  <Icon {...p}>
    <path d="M20 12.2c0 4.6-3.3 7.8-8 7.8a8 8 0 1 1 5.4-13.9" />
    <path d="M12.5 12H20" />
  </Icon>
);
