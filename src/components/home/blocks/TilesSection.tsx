import Link from "next/link";
import type { CSSProperties } from "react";
import { companyHref } from "@/content/company";
import { getCompanyData } from "@/lib/cms/company";
import type { CmsLink } from "@/lib/cms/link";
import type { Tile, TilesBlock, TilesLayout } from "@/lib/cms/home";
import { mosaicSpans } from "@/lib/mosaic";
import { CmsPicture } from "@/components/CmsPicture";
import { IconArrow } from "@/components/icons";
import { ActiveLink } from "@/components/home/ActiveLink";
import { HOME_BACKGROUND_CLASS } from "@/components/home/tone";

const COLUMNS_GRID: Record<Exclude<TilesLayout, "mosaic">, string> = {
  "columns-2": "sm:grid-cols-2",
  "columns-3": "sm:grid-cols-2 lg:grid-cols-3",
  "columns-4": "sm:grid-cols-2 lg:grid-cols-4",
};
const COLUMNS_SIZES: Record<Exclude<TilesLayout, "mosaic">, string> = {
  "columns-2": "(min-width: 640px) 50vw, 100vw",
  "columns-3": "(min-width: 1024px) 34vw, (min-width: 640px) 50vw, 100vw",
  "columns-4": "(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw",
};

const MOSAIC_GRID =
  "grid-flow-dense md:grid-cols-2 md:auto-rows-[calc((100cqw_-_1rem)_*_0.625)] lg:grid-cols-4 lg:auto-rows-[calc((100cqw_-_3rem)_*_0.3125)]";
const MOSAIC_CELL =
  "aspect-[4/5] md:aspect-auto md:col-span-(--md-cols) md:row-span-(--md-rows) lg:col-span-(--lg-cols) lg:row-span-(--lg-rows)";

type TileProps = {
  tile: Tile;
  titleId: string;
  heading: "h2" | "h3";
  sizes: string;
  priority: boolean;
};

function TileView({ tile, titleId, heading: Heading, sizes, priority, link }: TileProps & { link: CmsLink | null }) {
  const className = "group sweep relative block h-full overflow-hidden bg-steel";
  const content = (
    <>
      <CmsPicture
        image={tile.image}
        sizes={sizes}
        priority={priority}
        className="absolute inset-0 h-full w-full transition-transform duration-700 group-hover:scale-[1.03]"
      />
      <div className="absolute bottom-0 left-0 max-w-[calc(100%-1.5rem)] bg-void py-4 pr-9 pl-5 [clip-path:polygon(0_0,calc(100%-1rem)_0,100%_100%,0_100%)]">
        <Heading id={titleId} className="heading text-lg text-white md:text-xl">
          {tile.title}
          {tile.link ? (
            <IconArrow className={`ml-2 inline-block align-[-0.125em] text-red-hot ${link ? "" : "invisible"}`} />
          ) : null}
        </Heading>
        {tile.text ? <p className="mt-1.5 text-sm text-fog">{tile.text}</p> : null}
      </div>
    </>
  );
  if (!link) return <div className={className}>{content}</div>;
  if (link.href.startsWith("/")) {
    return (
      <Link href={link.href} aria-labelledby={titleId} className={className}>
        {content}
      </Link>
    );
  }
  return (
    <a
      href={link.href}
      aria-labelledby={titleId}
      data-place={link.kind === "telefon" ? "kafelek" : undefined}
      className={className}
    >
      {content}
    </a>
  );
}

async function PhoneTile({ link, ...props }: TileProps & { link: CmsLink }) {
  const { phoneHref } = await getCompanyData();
  return <TileView {...props} link={{ ...link, href: companyHref(link.href, phoneHref) }} />;
}

function TileItem(props: TileProps) {
  if (props.tile.link?.kind === "telefon") return <PhoneTile {...props} link={props.tile.link} />;
  return <ActiveLink link={props.tile.link} render={(link) => <TileView {...props} link={link} />} />;
}

export function TilesSection({ block, headingId, priority }: { block: TilesBlock; headingId: string; priority: boolean }) {
  const heading = block.title ? "h3" : "h2";
  const titleId = (i: number) => `${headingId}-kafelek-${i + 1}`;

  const layout = block.layout;
  let list;
  if (layout === "mosaic") {
    const spans = mosaicSpans(block.tiles.map((tile) => tile.size));
    list = (
      <div className="@container">
        <ul className={`grid grid-cols-1 gap-4 ${MOSAIC_GRID}`}>
          {block.tiles.map((tile, i) => {
            const md = spans.md[i]!;
            const lg = spans.lg[i]!;
            const style = {
              "--md-cols": md.cols,
              "--md-rows": md.rows,
              "--lg-cols": lg.cols,
              "--lg-rows": lg.rows,
            } as CSSProperties;
            const sizes =
              lg.cols > 1 || lg.rows > 1 ? "(min-width: 768px) 50vw, 100vw" : "(min-width: 1024px) 25vw, (min-width: 768px) 50vw, 100vw";
            return (
              <li key={i} style={style} className={MOSAIC_CELL} data-rozmiar={tile.size}>
                <TileItem tile={tile} titleId={titleId(i)} heading={heading} sizes={sizes} priority={priority && i === 0} />
              </li>
            );
          })}
        </ul>
      </div>
    );
  } else {
    list = (
      <ul className={`grid grid-cols-1 gap-4 ${COLUMNS_GRID[layout]}`}>
        {block.tiles.map((tile, i) => (
          <li key={i} className="aspect-[4/5]">
            <TileItem
              tile={tile}
              titleId={titleId(i)}
              heading={heading}
              sizes={COLUMNS_SIZES[layout]}
              priority={priority && i === 0}
            />
          </li>
        ))}
      </ul>
    );
  }

  return (
    <section
      aria-labelledby={block.title ? headingId : undefined}
      className={`${HOME_BACKGROUND_CLASS[block.background]} py-20 md:py-28`}
    >
      <div className="mx-auto max-w-7xl px-5 md:px-8">
        {block.title ? (
          <h2 id={headingId} className="display mb-12 max-w-3xl text-4xl md:text-6xl">
            {block.title}
          </h2>
        ) : null}
        {list}
      </div>
    </section>
  );
}
