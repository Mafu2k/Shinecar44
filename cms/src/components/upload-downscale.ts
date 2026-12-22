export const DOWNSCALE_MAX_EDGE = 2400;
export const DOWNSCALE_TARGET_BYTES = 3_800_000;
export const DOWNSCALE_QUALITY = 0.85;
export const DOWNSCALE_MIN_QUALITY = 0.7;

const DOWNSCALABLE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

const EXTENSION_BY_TYPE: Record<string, "jpg" | "png" | "webp"> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export function isDownscalableType(type: string): boolean {
  return DOWNSCALABLE_TYPES.has(type);
}

export function needsDownscale(
  file: { type: string; size: number },
  dims: { width: number; height: number },
): boolean {
  if (!isDownscalableType(file.type)) return false;
  return file.size > DOWNSCALE_TARGET_BYTES || Math.max(dims.width, dims.height) > DOWNSCALE_MAX_EDGE;
}

export function targetSize(
  width: number,
  height: number,
  maxEdge: number = DOWNSCALE_MAX_EDGE,
): { width: number; height: number } {
  const scale = Math.min(1, maxEdge / Math.max(width, height));
  return { width: Math.round(width * scale), height: Math.round(height * scale) };
}

export function withExtension(name: string, extension: "jpg" | "png" | "webp"): string {
  const dot = name.lastIndexOf(".");
  const base = dot > 0 ? name.slice(0, dot) : name;
  return `${base}.${extension}`;
}

export function qualitySteps(
  start: number = DOWNSCALE_QUALITY,
  min: number = DOWNSCALE_MIN_QUALITY,
  step = 0.05,
): number[] {
  const steps: number[] = [];
  for (let quality = start; quality >= min - 1e-9; quality -= step) {
    steps.push(Math.round(quality * 100) / 100);
  }
  return steps;
}

export async function encodeWithinBudget(
  encode: (quality: number) => Promise<Blob | null>,
  targetBytes: number = DOWNSCALE_TARGET_BYTES,
): Promise<Blob | null> {
  let blob: Blob | null = null;
  for (const quality of qualitySteps()) {
    blob = await encode(quality);
    if (!blob || blob.size <= targetBytes) return blob;
  }
  return blob;
}

type Decoded = { source: CanvasImageSource; width: number; height: number; release: () => void };

function decodeWithImageElement(file: File): Promise<Decoded | null> {
  if (typeof Image !== "function" || typeof URL.createObjectURL !== "function") {
    return Promise.resolve(null);
  }
  const url = URL.createObjectURL(file);
  const image = new Image();
  image.src = url;
  return image.decode().then(
    () => ({
      source: image,
      width: image.naturalWidth,
      height: image.naturalHeight,
      release: () => URL.revokeObjectURL(url),
    }),
    () => {
      URL.revokeObjectURL(url);
      return null;
    },
  );
}

async function decode(file: File): Promise<Decoded | null> {
  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
      return {
        source: bitmap,
        width: bitmap.width,
        height: bitmap.height,
        release: () => bitmap.close(),
      };
    } catch {
    }
  }
  return decodeWithImageElement(file);
}

function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality?: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}

function hasTransparency(context: CanvasRenderingContext2D, width: number, height: number): boolean {
  const { data } = context.getImageData(0, 0, width, height);
  for (let i = 3; i < data.length; i += 4) {
    if (data[i]! < 255) return true;
  }
  return false;
}

export async function downscaleImage(file: File): Promise<File> {
  if (!isDownscalableType(file.type)) return file;
  const image = await decode(file);
  if (!image) return file;
  try {
    if (!needsDownscale(file, image)) return file;
    const size = targetSize(image.width, image.height);
    const canvas = document.createElement("canvas");
    canvas.width = size.width;
    canvas.height = size.height;
    const context = canvas.getContext("2d");
    if (!context) return file;
    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = "high";
    context.drawImage(image.source, 0, 0, size.width, size.height);

    const keepAlpha = file.type !== "image/jpeg" && hasTransparency(context, size.width, size.height);
    const outputType = keepAlpha ? file.type : "image/jpeg";
    const blob =
      outputType === "image/png"
        ? await canvasToBlob(canvas, outputType)
        : await encodeWithinBudget((quality) => canvasToBlob(canvas, outputType, quality));
    canvas.width = 0;
    canvas.height = 0;
    if (!blob || blob.size === 0) return file;

    const resized = size.width !== image.width || size.height !== image.height;
    if (!resized && blob.size >= file.size) return file;
    const type = EXTENSION_BY_TYPE[blob.type] ? blob.type : outputType;
    return new File([blob], withExtension(file.name, EXTENSION_BY_TYPE[type] ?? "jpg"), {
      type,
      lastModified: file.lastModified,
    });
  } catch {
    return file;
  } finally {
    image.release();
  }
}

function hasCandidate(files: File[]): boolean {
  return files.some((file) => isDownscalableType(file.type));
}

type TransferEvent = DragEvent | ClipboardEvent;

export function installUploadDownscale(
  win: Window & typeof globalThis,
  onBusyChange: (busy: boolean) => void,
): () => void {
  if (typeof win.DataTransfer !== "function") return () => {};

  const replayed = new WeakSet<Event>();
  let pending = 0;

  const toTransfer = (files: File[]): DataTransfer => {
    const transfer = new win.DataTransfer();
    for (const file of files) transfer.items.add(file);
    return transfer;
  };

  const makeDrop = (transfer: DataTransfer) =>
    new win.DragEvent("drop", { bubbles: true, cancelable: true, dataTransfer: transfer });
  const makePaste = (transfer: DataTransfer) =>
    new win.ClipboardEvent("paste", { bubbles: true, cancelable: true, clipboardData: transfer });
  const transferOf = (event: TransferEvent) =>
    "dataTransfer" in event ? event.dataTransfer : event.clipboardData;

  const supported = (make: (transfer: DataTransfer) => TransferEvent) => {
    try {
      const probe = toTransfer([new win.File(["x"], "x.txt", { type: "text/plain" })]);
      return transferOf(make(probe))?.files.length === 1;
    } catch {
      return false;
    }
  };
  const canReplayDrop = supported(makeDrop);
  const canReplayPaste = supported(makePaste);

  async function shrinkAll(files: File[]): Promise<File[]> {
    pending += 1;
    if (pending === 1) onBusyChange(true);
    try {
      const result: File[] = [];
      for (const file of files) result.push(await downscaleImage(file).catch(() => file));
      return result;
    } finally {
      pending -= 1;
      if (pending === 0) onBusyChange(false);
    }
  }

  const onChange = (event: Event) => {
    if (replayed.has(event)) return;
    const input = event.target;
    if (!(input instanceof win.HTMLInputElement) || input.type !== "file") return;
    const files = Array.from(input.files ?? []);
    if (!hasCandidate(files)) return;
    event.stopImmediatePropagation();
    void shrinkAll(files).then((result) => {
      try {
        input.files = toTransfer(result).files;
      } catch {
      }
      const replay = new win.Event("change", { bubbles: true });
      replayed.add(replay);
      input.dispatchEvent(replay);
    });
  };

  const intercept =
    (enabled: boolean, make: (transfer: DataTransfer) => TransferEvent) => (event: TransferEvent) => {
      if (!enabled || replayed.has(event)) return;
      const target = event.target;
      if (!(target instanceof win.Element) || !target.closest(".dropzone")) return;
      const files = Array.from(transferOf(event)?.files ?? []);
      if (!hasCandidate(files)) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      void shrinkAll(files).then((result) => {
        const replay = make(toTransfer(result));
        replayed.add(replay);
        target.dispatchEvent(replay);
      });
    };

  const onDrop = intercept(canReplayDrop, makeDrop) as (event: Event) => void;
  const onPaste = intercept(canReplayPaste, makePaste) as (event: Event) => void;

  win.addEventListener("change", onChange, true);
  win.addEventListener("drop", onDrop, true);
  win.addEventListener("paste", onPaste, true);
  return () => {
    win.removeEventListener("change", onChange, true);
    win.removeEventListener("drop", onDrop, true);
    win.removeEventListener("paste", onPaste, true);
  };
}
