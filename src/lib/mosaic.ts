import type { TileSize } from "@/lib/cms/home";

export type Span = { cols: number; rows: number };
export type Placement = { row: number; col: number };

export const MOSAIC_COLUMNS = { md: 2, lg: 4 } as const;

const BASE: Record<TileSize, Span> = {
  normal: { cols: 1, rows: 1 },
  wide: { cols: 2, rows: 1 },
  tall: { cols: 1, rows: 2 },
};

export function packDense(spans: readonly Span[], columns: number): { placements: Placement[]; rows: number } {
  const taken: boolean[][] = [];
  const free = (row: number, col: number) => !taken[row]?.[col];
  const fits = (row: number, col: number, span: Span) => {
    if (col + span.cols > columns) return false;
    for (let r = row; r < row + span.rows; r++) for (let c = col; c < col + span.cols; c++) if (!free(r, c)) return false;
    return true;
  };
  const placements = spans.map((span) => {
    for (let row = 0; ; row++) {
      for (let col = 0; col < columns; col++) {
        if (!fits(row, col, span)) continue;
        for (let r = row; r < row + span.rows; r++) {
          taken[r] ??= Array<boolean>(columns).fill(false);
          for (let c = col; c < col + span.cols; c++) taken[r]![c] = true;
        }
        return { row, col };
      }
    }
  });
  return { placements, rows: taken.length };
}

export function countHoles(spans: readonly Span[], columns: number): number {
  const { rows } = packDense(spans, columns);
  return rows * columns - spans.reduce((sum, span) => sum + span.cols * span.rows, 0);
}

const MAX_ROWS = 3;
const SEARCH_BUDGET = 5000;

export type MosaicFit = { spans: Span[]; growth: number; fallback: boolean };

const keyOf = (spans: readonly Span[]) => spans.map((span) => `${span.cols}x${span.rows}`).join(",");

export function fitMosaic(sizes: readonly TileSize[], columns: number, budget = SEARCH_BUDGET): MosaicFit {
  const start = sizes.map((size) => ({ ...BASE[size], cols: Math.min(BASE[size].cols, columns) }));
  const seen = new Set([keyOf(start)]);
  let frontier: Span[][] = [start];
  let checked = 0;
  for (let growth = 0; frontier.length > 0 && checked <= budget; growth++) {
    const next: Span[][] = [];
    for (const spans of frontier) {
      checked++;
      if (countHoles(spans, columns) === 0) return { spans, growth, fallback: false };
      if (checked > budget) break;
      for (let i = spans.length - 1; i >= 0; i--) {
        for (const grown of [
          { cols: spans[i]!.cols + 1, rows: spans[i]!.rows },
          { cols: spans[i]!.cols, rows: spans[i]!.rows + 1 },
        ]) {
          if (grown.cols > columns || grown.rows > MAX_ROWS) continue;
          const candidate = spans.map((span, j) => (j === i ? grown : span));
          const key = keyOf(candidate);
          if (seen.has(key)) continue;
          seen.add(key);
          next.push(candidate);
        }
      }
    }
    frontier = next;
  }
  const spans = start.map((span) => ({ cols: columns, rows: span.rows }));
  return {
    spans,
    growth: spans.reduce((sum, span, i) => sum + span.cols - start[i]!.cols, 0),
    fallback: true,
  };
}

export function mosaicSpans(sizes: readonly TileSize[]): { md: Span[]; lg: Span[] } {
  return { md: fitMosaic(sizes, MOSAIC_COLUMNS.md).spans, lg: fitMosaic(sizes, MOSAIC_COLUMNS.lg).spans };
}
