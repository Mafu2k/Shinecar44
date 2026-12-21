import { panelPath } from "./panel-path";

export function isPanelSegment(segment: string): boolean {
  try {
    return `/${segment}` === panelPath();
  } catch {
    return false;
  }
}
