import {
  DEFAULT_SIZE,
  EXCLUSIVE_GROUPS,
  REQUIRES,
  SERVICE_IDS,
  isServiceId,
  isSizeId,
  type ServiceId,
  type SizeId,
} from "@/data/services";

export type CalcState = { size: SizeId; checked: ServiceId[] };

function ordered(set: ReadonlySet<ServiceId>): ServiceId[] {
  return SERVICE_IDS.filter((id) => set.has(id));
}

export function requiredBy(checked: readonly ServiceId[]): Map<ServiceId, ServiceId[]> {
  const result = new Map<ServiceId, ServiceId[]>();
  for (const trigger of SERVICE_IDS) {
    if (!checked.includes(trigger)) continue;
    for (const dep of REQUIRES[trigger] ?? []) {
      result.set(dep, [...(result.get(dep) ?? []), trigger]);
    }
  }
  return result;
}

export function isLocked(checked: readonly ServiceId[], id: ServiceId): boolean {
  return requiredBy(checked).has(id);
}

function addRequirements(set: Set<ServiceId>): void {
  let grew = true;
  while (grew) {
    grew = false;
    for (const trigger of [...set]) {
      for (const dep of REQUIRES[trigger] ?? []) {
        if (!set.has(dep)) {
          set.add(dep);
          grew = true;
        }
      }
    }
  }
}

function enforceExclusivity(set: Set<ServiceId>, lastChanged: ServiceId): void {
  const locked = requiredBy(ordered(set));
  for (const group of EXCLUSIVE_GROUPS) {
    const inGroup = group.filter((id) => set.has(id));
    if (inGroup.length <= 1) continue;
    const keep =
      inGroup.find((id) => locked.has(id)) ??
      (inGroup.includes(lastChanged) ? lastChanged : inGroup[inGroup.length - 1]);
    for (const id of inGroup) {
      if (id !== keep && !locked.has(id)) set.delete(id);
    }
  }
}

export function applyChange(checked: readonly ServiceId[], id: ServiceId, on: boolean): ServiceId[] {
  if (!on && isLocked(checked, id)) return ordered(new Set(checked));
  const set = new Set(checked);
  if (on) set.add(id);
  else set.delete(id);
  addRequirements(set);
  enforceExclusivity(set, id);
  addRequirements(set);
  return ordered(set);
}

export function withRequirements(ids: readonly ServiceId[]): ServiceId[] {
  return ids.reduce<ServiceId[]>((acc, id) => applyChange(acc, id, true), []);
}

export function parseCalcParams(params: URLSearchParams): CalcState {
  const rawSize = params.get("rozmiar");
  const size = isSizeId(rawSize) ? rawSize : DEFAULT_SIZE;
  const ids = (params.get("u") ?? "").split(",").map((s) => s.trim()).filter(isServiceId);
  return { size, checked: withRequirements(ids) };
}

export function toCalcSearch({ size, checked }: CalcState): string {
  const search = `?rozmiar=${size}`;
  const list = ordered(new Set(checked));
  return list.length ? `${search}&u=${list.join(",")}` : search;
}

export function calculatorHref(ids: readonly ServiceId[], size: SizeId = DEFAULT_SIZE): string {
  return `/kalkulator${toCalcSearch({ size, checked: withRequirements(ids) })}`;
}
