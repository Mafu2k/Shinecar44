import { IconChevron } from "@/components/icons";

export function FaqList({ items }: { items: { q: string; a: string }[] }) {
  return (
    <div className="divide-y divide-ink/15 border-y border-ink/15">
      {items.map((item) => (
        <details key={item.q} className="group">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 text-lg font-semibold [&::-webkit-details-marker]:hidden">
            {item.q}
            <IconChevron className="shrink-0 text-xl transition-transform duration-300 group-open:rotate-180" />
          </summary>
          <p className="max-w-3xl pb-6 text-graphite">{item.a}</p>
        </details>
      ))}
    </div>
  );
}
