import { Gutter } from "@payloadcms/ui";
import Link from "next/link";
import type { AdminViewServerProps } from "payload";
import { dashboardTiles, getDashboardData } from "../lib/dashboard-data";
import "./dashboard.css";

type Entry = { key: string; label: string; meta?: string; href: string };

type ListProps = { title: string; entries: Entry[]; empty: string; failed: boolean; more?: number };

function List({ title, entries, empty, failed, more = 0 }: ListProps) {
  return (
    <section className="dash-section">
      <h2>{title}</h2>
      {failed ? <p className="dash-error">Nie udało się wczytać listy.</p> : null}
      {entries.length ? (
        <ul className="dash-list">
          {entries.map((entry) => (
            <li key={entry.key}>
              <Link href={entry.href} prefetch={false}>
                <span>{entry.label}</span>
                {entry.meta ? <span className="dash-meta">{entry.meta}</span> : null}
              </Link>
            </li>
          ))}
        </ul>
      ) : failed ? null : (
        <p className="dash-empty">{empty}</p>
      )}
      {more > 0 ? <p className="dash-more">i jeszcze {more}</p> : null}
    </section>
  );
}

const until = (endsAt: string | null) => (endsAt ? `do ${endsAt}` : "bez daty końca");

export async function Dashboard({ initPageResult }: AdminViewServerProps) {
  const { req } = initPageResult;
  const { activeOffers, activeBars, drafts, moreDrafts, failed } = await getDashboardData(req, new Date());
  const tiles = dashboardTiles(req.user?.rola, req.payload.config.routes.admin);
  const active: Entry[] = [
    ...activeOffers.map((offer) => ({
      key: offer.href,
      label: `Oferta: ${offer.title}`,
      meta: until(offer.endsAt),
      href: offer.href,
    })),
    ...activeBars.map((bar) => ({ key: bar.href, label: `Pasek: ${bar.text}`, meta: until(bar.endsAt), href: bar.href })),
  ];

  return (
    <Gutter className="dash">
      <h1>Co chcesz zrobić?</h1>
      <ul className="dash-tiles">
        {tiles.map((tile) => (
          <li key={tile.href}>
            <Link className="dash-tile" href={tile.href} prefetch={false}>
              <span className="dash-tile-label">{tile.label}</span>
              <span className="dash-meta">{tile.hint}</span>
            </Link>
          </li>
        ))}
      </ul>
      <div className="dash-columns">
        <List
          title="Teraz na stronie"
          entries={active}
          empty="Nie ma teraz aktywnych ofert ani pasków."
          failed={failed.active}
        />
        <List
          title="Szkice do opublikowania"
          entries={drafts.map((draft) => ({
            key: draft.href,
            label: draft.label,
            meta: `zmieniono ${draft.changedAt}`,
            href: draft.href,
          }))}
          empty="Wszystko jest opublikowane."
          failed={failed.drafts}
          more={moreDrafts}
        />
      </div>
    </Gutter>
  );
}
