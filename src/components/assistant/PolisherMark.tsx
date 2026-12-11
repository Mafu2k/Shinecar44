export function PolisherMark({ spinning }: { spinning: boolean }) {
  return (
    <svg viewBox="0 0 120 64" className="h-full w-full" aria-hidden="true">
      <g fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        <path d="M44 22h46a10 10 0 0 1 10 10v0a10 10 0 0 1-10 10H58" strokeWidth="4" className="text-white" />
        <path d="M90 32h22" strokeWidth="6" className="text-white" />
        <path d="M60 22v-8h16v8" strokeWidth="4" className="text-white" />
        <path d="M44 22v20" strokeWidth="4" className="text-white" />
      </g>
      <g className={spinning ? "polisher-pad is-spinning" : "polisher-pad"} style={{ transformOrigin: "26px 32px" }}>
        <circle cx="26" cy="32" r="22" className="fill-red" />
        <circle cx="26" cy="32" r="14" fill="none" stroke="#fff" strokeOpacity="0.35" strokeWidth="2" />
        <path d="M26 10v8M26 46v8M4 32h8M40 32h8" stroke="#fff" strokeOpacity="0.55" strokeWidth="2.5" strokeLinecap="round" />
        <circle cx="26" cy="32" r="4" fill="#fff" />
      </g>
    </svg>
  );
}
