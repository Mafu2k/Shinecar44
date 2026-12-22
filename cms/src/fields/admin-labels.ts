export function newDocLabel(text: string, titleField?: string) {
  return [{ path: "/components/NewDocLabel#NewDocLabel", clientProps: { text, titleField } }];
}

export function arrayLabels(name: string, accusative: string, plural: string) {
  return {
    labels: { singular: accusative, plural },
    rowLabel: { path: "/components/ArrayRowLabel#ArrayRowLabel", clientProps: { name } },
  };
}
