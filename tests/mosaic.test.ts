import { describe, expect, it } from "vitest";
import { MOSAIC_COLUMNS, countHoles, fitMosaic, mosaicSpans, packDense, type Span } from "@/lib/mosaic";
import type { TileSize } from "@/lib/cms/home";

const SIZES: TileSize[] = ["normal", "wide", "tall"];
const BASE: Record<TileSize, Span> = { normal: { cols: 1, rows: 1 }, wide: { cols: 2, rows: 1 }, tall: { cols: 1, rows: 2 } };

function cells(spans: readonly Span[], columns: number): number[][] {
  const { placements, rows } = packDense(spans, columns);
  const grid = Array.from({ length: rows }, () => Array<number>(columns).fill(-1));
  placements.forEach((p, i) => {
    for (let r = p.row; r < p.row + spans[i]!.rows; r++)
      for (let c = p.col; c < p.col + spans[i]!.cols; c++) {
        if (grid[r]![c] !== -1) throw new Error(`nakładanie w ${r},${c}`);
        grid[r]![c] = i;
      }
  });
  return grid;
}

const holes = (grid: number[][]) => grid.flat().filter((cell) => cell === -1).length;

function problems(sizes: TileSize[]): string[] {
  const found: string[] = [];
  for (const [name, columns] of [["md", MOSAIC_COLUMNS.md], ["lg", MOSAIC_COLUMNS.lg]] as const) {
    const fit = fitMosaic(sizes, columns);
    const result = fit.spans;
    if (result.length !== sizes.length) found.push(`${name}: zła liczba kafelków`);
    result.forEach((span, i) => {
      const base = BASE[sizes[i]!];
      if (span.cols < Math.min(base.cols, columns) || span.rows < base.rows) found.push(`${name}: kafelek ${i} mniejszy`);
      if (span.cols > columns) found.push(`${name}: kafelek ${i} szerszy niż siatka`);
    });
    if (holes(cells(result, columns)) > 0) found.push(`${name}: dziura (${sizes.join(", ")})`);
    if (fit.fallback) found.push(`${name}: zapas zamiast szukania (${sizes.join(", ")})`);
    if (fit.growth > 3) found.push(`${name}: powiększenie o ${fit.growth} (${sizes.join(", ")})`);
  }
  return found;
}

function* sequences(length: number): Generator<TileSize[]> {
  if (length === 0) {
    yield [];
    return;
  }
  for (const rest of sequences(length - 1)) for (const size of SIZES) yield [...rest, size];
}

describe("mozaika bez dziur", () => {
  it("rozmieszcza jak CSS grid-auto-flow: dense", () => {
    const spans: Span[] = [
      { cols: 1, rows: 1 },
      { cols: 2, rows: 1 },
      { cols: 2, rows: 1 },
      { cols: 1, rows: 1 },
    ];
    expect(cells(spans, 4)).toEqual([
      [0, 1, 1, 3],
      [2, 2, -1, -1],
    ]);
  });

  it("kolejności, przy których dawniej zostawała dziura na komputerze", () => {
    for (const order of [
      "wide,tall,normal,tall,wide",
      "wide,tall,tall,tall,wide",
      "tall,wide,tall,tall,wide",
      "normal,wide,tall,normal,tall,wide",
    ]) {
      expect(problems(order.split(",") as TileSize[]), order).toEqual([]);
    }
  });

  it("każda kolejność 2–8 kafelków: bez dziur na 2 i 4 kolumnach, żaden kafelek nie maleje", () => {
    const failures: string[] = [];
    for (let n = 2; n <= 8; n++) for (const sizes of sequences(n)) failures.push(...problems(sizes));
    expect(failures.slice(0, 10)).toEqual([]);
  }, 60_000);

  it("losowe kolejności 9–12 kafelków (stałe ziarno): bez dziur, żaden kafelek nie maleje", () => {
    let seed = 20261222;
    const random = () => {
      seed = (seed * 1103515245 + 12345) % 2147483648;
      return seed / 2147483648;
    };
    const failures: string[] = [];
    for (let t = 0; t < 1500; t++) {
      const n = 9 + Math.floor(random() * 4);
      failures.push(...problems(Array.from({ length: n }, () => SIZES[Math.floor(random() * 3)]!)));
    }
    expect(failures.slice(0, 10)).toEqual([]);
  }, 60_000);


  it("zapas po przekroczeniu budżetu: pełna szerokość, bez dziur i bez zmniejszania", () => {
    const sizes: TileSize[] = ["wide", "tall", "normal", "tall", "wide"];
    const fit = fitMosaic(sizes, 4, 0);
    expect(fit.fallback).toBe(true);
    expect(fit.spans).toEqual(sizes.map((size) => ({ cols: 4, rows: BASE[size].rows })));
    expect(countHoles(fit.spans, 4)).toBe(0);
  });

  it("powiększa możliwie mało i nie rusza układu, który już jest pełny", () => {
    expect(fitMosaic(["normal", "normal", "normal", "normal", "normal"], 4)).toMatchObject({
      growth: 2,
      spans: [
        { cols: 1, rows: 1 },
        { cols: 1, rows: 1 },
        { cols: 2, rows: 2 },
        { cols: 1, rows: 1 },
        { cols: 1, rows: 1 },
      ],
    });
    expect(fitMosaic(["wide", "tall", "normal", "tall", "wide"], 4).growth).toBe(2);
    expect(fitMosaic(["wide", "tall", "normal", "normal", "normal", "normal"], 4)).toMatchObject({ growth: 0 });
  });

  it("mosaicSpans to wynik dla tabletu i komputera", () => {
    const sizes: TileSize[] = ["wide", "tall", "normal", "tall", "wide"];
    expect(mosaicSpans(sizes)).toEqual({ md: fitMosaic(sizes, 2).spans, lg: fitMosaic(sizes, 4).spans });
  });

  it("szeroki na tablecie zajmuje cały rząd, wysoki dwa rzędy; zwykły jedną komórkę, gdy nie trzeba łatać", () => {
    const { md, lg } = mosaicSpans(["wide", "tall", "normal", "normal", "normal", "normal"]);
    expect(md[0]).toEqual({ cols: 2, rows: 1 });
    expect(lg[0]).toEqual({ cols: 2, rows: 1 });
    expect(lg[1]).toEqual({ cols: 1, rows: 2 });
    expect(lg[2]).toEqual({ cols: 1, rows: 1 });
  });
});
