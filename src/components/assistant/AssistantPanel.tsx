"use client";

import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useCompanyData } from "@/components/company/CompanyDataProvider";
import { track } from "@/lib/analytics";
import { STARTERS, type Starter } from "@/lib/assistant/fallback";
import { ASSISTANT_TOOL, MAX_USER_CHARS } from "@/lib/assistant/model";
import { toCards, type RecommendationCard } from "@/lib/assistant/recommend";
import { IconClose, IconPhone, IconSend } from "@/components/icons";
import { RecommendationCards } from "@/components/assistant/RecommendationCards";

type LocalTurn = { id: string; question: string | null; reply: string; cards: RecommendationCard[] };

type ToolPart = { type: string; state?: string; output?: { cards?: RecommendationCard[] } };

const transport = new DefaultChatTransport({ api: "/api/asystent" });

export default function AssistantPanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  const company = useCompanyData();
  const [local, setLocal] = useState<LocalTurn[]>([]);
  const pendingStarter = useRef<Starter | null>(null);
  const { messages, sendMessage, status, error } = useChat({
    transport,
    onError: () => {
      const starter = pendingStarter.current;
      pendingStarter.current = null;
      if (starter) answerLocally(starter, false);
    },
  });
  const [input, setInput] = useState("");
  const offline = Boolean(error);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const trapRef = useRef<HTMLInputElement>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  const busy = status === "submitted" || status === "streaming";

  useEffect(() => {
    if (!open) return;
    if (window.matchMedia("(pointer: fine)").matches) inputRef.current?.focus();
    else panelRef.current?.focus();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, local, status]);

  function answerLocally(starter: Starter, showQuestion = true) {
    const cards = toCards({ ids: starter.ids, size: "sredni" });
    const question = showQuestion ? starter.prompt : null;
    setLocal((turns) => [...turns, { id: `${starter.label}-${turns.length}`, question, reply: starter.reply, cards }]);
    track("assistant_recommendation", { source: "starter" });
  }

  function ask(text: string, starter: Starter | null = null) {
    const trimmed = text.trim();
    if (!trimmed || busy) return;
    if (offline) {
      if (starter) answerLocally(starter);
      return;
    }
    pendingStarter.current = starter;
    void sendMessage({ text: trimmed }, { body: { website: trapRef.current?.value ?? "" } });
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    ask(input);
    setInput("");
  }

  const started = messages.length > 0 || local.length > 0;

  return (
    <section
      ref={panelRef}
      tabIndex={-1}
      id="asystent"
      role="dialog"
      aria-label="Asystent SHINE CAR 44"
      data-open={open}
      className="assistant-panel fixed inset-x-0 outline-none bottom-0 z-50 flex max-h-[85dvh] flex-col bg-coal text-white shadow-[0_-10px_40px_rgb(0_0_0/0.5)] sm:inset-x-auto sm:right-6 sm:bottom-28 sm:max-h-[min(42rem,80dvh)] sm:w-[26rem]"
    >
      <header className="flex items-center justify-between gap-4 border-b border-white/10 px-5 py-4">
        <div>
          <h2 className="heading text-lg">Asystent wyboru usługi</h2>
          <p className="text-sm text-fog">Opisz problem z autem, a podpowiem usługę i cenę.</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Zamknij asystenta"
          className="grid size-11 shrink-0 place-items-center text-xl text-fog hover:text-white"
        >
          <IconClose />
        </button>
      </header>

      <div ref={logRef} className="flex-1 space-y-4 overflow-y-auto px-5 py-5" aria-live="polite">
        <p className="max-w-[85%] bg-steel px-4 py-3 text-[0.95rem]">
          Cześć! Napisz, co dzieje się z twoim autem, np. „plamy na fotelach i porysowany lakier”. Polecę usługi z
          naszego cennika.
        </p>

        {messages.map((m) => (
          <div key={m.id} className={m.role === "user" ? "flex justify-end" : "space-y-3"}>
            {m.parts.map((part, i) => {
              if (part.type === "text") {
                return (
                  <p
                    key={i}
                    className={`max-w-[85%] px-4 py-3 text-[0.95rem] whitespace-pre-wrap ${
                      m.role === "user" ? "bg-red text-white" : "bg-steel"
                    }`}
                  >
                    {part.text}
                  </p>
                );
              }
              const tp = part as ToolPart;
              if (tp.type === `tool-${ASSISTANT_TOOL}` && tp.state === "output-available" && tp.output?.cards?.length) {
                return <RecommendationCards key={i} cards={tp.output.cards} />;
              }
              return null;
            })}
          </div>
        ))}

        {local.map((turn) => (
          <div key={turn.id} className="space-y-3">
            {turn.question ? (
              <div className="flex justify-end">
                <p className="max-w-[85%] bg-red px-4 py-3 text-[0.95rem]">{turn.question}</p>
              </div>
            ) : null}
            <p className="max-w-[85%] bg-steel px-4 py-3 text-[0.95rem]">
              {turn.reply} Ceny dla średniego auta, orientacyjne.
            </p>
            <RecommendationCards cards={turn.cards} />
          </div>
        ))}

        {status === "submitted" ? <p className="text-sm text-fog">Asystent pisze…</p> : null}

        {offline ? (
          <div className="border border-white/15 px-4 py-3 text-sm">
            <p>Asystent jest chwilowo niedostępny. Wybierz temat poniżej albo zadzwoń.</p>
            <a href={company.phoneHref} className="mt-2 inline-flex items-center gap-2 font-semibold text-red-hot">
              <IconPhone /> {company.phone}
            </a>
          </div>
        ) : null}

        {!started || offline ? (
          <ul className="flex flex-wrap gap-2" aria-label="Podpowiedzi">
            {STARTERS.map((s) => (
              <li key={s.label}>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => ask(s.prompt, s)}
                  className="border border-white/20 px-3 py-2 text-sm transition-colors hover:border-red hover:bg-red disabled:opacity-50"
                >
                  {s.label}
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </div>

      <form onSubmit={onSubmit} className="border-t border-white/10 p-4">
        <input
          ref={trapRef}
          type="text"
          name="website"
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
          className="absolute -left-[9999px] h-px w-px opacity-0"
        />
        <label htmlFor="asystent-pole" className="sr-only">
          Twoje pytanie
        </label>
        <div className="flex items-end gap-2">
          <textarea
            id="asystent-pole"
            ref={inputRef}
            value={input}
            maxLength={MAX_USER_CHARS}
            rows={2}
            disabled={offline}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                e.currentTarget.form?.requestSubmit();
              }
            }}
            placeholder={offline ? "Wybierz temat powyżej" : "Np. mam porysowany lakier i psią sierść w aucie"}
            className="min-h-12 flex-1 resize-none bg-ink px-3 py-2.5 text-[0.95rem] text-white placeholder:text-fog/80 focus:outline-2 focus:outline-red-hot disabled:opacity-60"
          />
          <button
            type="submit"
            disabled={busy || offline || !input.trim()}
            aria-label="Wyślij pytanie"
            className="grid size-12 shrink-0 place-items-center bg-red text-xl text-white transition-colors hover:bg-red-deep disabled:opacity-40"
          >
            <IconSend />
          </button>
        </div>
        <p className="mt-2 text-xs text-fog">
          Nie podawaj danych osobowych. Rozmowa jest przetwarzana przez dostawcę AI.{" "}
          <Link href="/polityka-prywatnosci" className="underline hover:text-white">
            Prywatność
          </Link>
        </p>
      </form>
    </section>
  );
}
