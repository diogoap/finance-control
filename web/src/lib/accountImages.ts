import api from './api';

// Uploaded account logos sit behind the API's header-based login, so a plain
// <img src="/api/..."> can't load them. Each image is fetched once through the
// API client and kept as an object URL for the rest of the session.

/** Side of the square image sent to the server (sharp at the largest size shown, 44px at 3x). */
const IMAGE_SIZE = 128;
/** Share of the circle's diameter the logo's diagonal may use, leaving a little breathing room. */
const FIT = 0.92;
/** Longest side of the small copy used to look at an image's pixels. */
const ANALYSIS_SIZE = 256;
const WHITE: Rgb = [255, 255, 255];
/** Files bigger than this aren't worth decoding in the browser. */
const MAX_INPUT_BYTES = 10 * 1024 * 1024;

export type AccountImageChange = { kind: 'keep' } | { kind: 'set'; blob: Blob } | { kind: 'remove' };

export class AccountImageError extends Error {
  constructor(public reason: 'tooLarge' | 'unreadable') {
    super(reason);
  }
}

const pending = new Map<string, Promise<string>>();
const ready = new Map<string, string>();

const keyOf = (accountId: string, version: string) => `${accountId}:${version}`;

/** Object URL of an image already loaded this session, so icons can show it on first render. */
export function peekAccountImage(accountId: string, version: string): string | undefined {
  return ready.get(keyOf(accountId, version));
}

export function loadAccountImage(accountId: string, version: string): Promise<string> {
  const key = keyOf(accountId, version);
  let request = pending.get(key);
  if (!request) {
    request = api
      .get<Blob>(`/accounts/${accountId}/image`, { params: { v: version }, responseType: 'blob' })
      .then((r) => {
        const url = URL.createObjectURL(r.data);
        ready.set(key, url);
        return url;
      })
      .catch((err) => {
        pending.delete(key);
        throw err;
      });
    pending.set(key, request);
  }
  return request;
}

export async function uploadAccountImage(accountId: string, image: Blob): Promise<string> {
  const { data } = await api.put<{ imageVersion: string }>(`/accounts/${accountId}/image`, {
    data: await toBase64(image),
  });
  // Seed the cache so lists show the new image without downloading it again.
  const key = keyOf(accountId, data.imageVersion);
  const url = URL.createObjectURL(image);
  ready.set(key, url);
  pending.set(key, Promise.resolve(url));
  return data.imageVersion;
}

export async function removeAccountImage(accountId: string): Promise<void> {
  await api.delete(`/accounts/${accountId}/image`);
}

/**
 * Turns the picked file into a 128x128 WebP (PNG where the browser can't encode WebP) that
 * reads well on the round badge: empty margins are trimmed, a background is chosen so the logo
 * stays visible (see `layoutFor`), and the logo is shrunk until all of it fits inside the
 * circle. Nothing is ever cut off. Anything the browser can open works, including SVG and phone
 * photo formats; the server only ever receives the re-encoded raster image.
 */
export async function prepareAccountImage(file: File): Promise<Blob> {
  if (file.size > MAX_INPUT_BYTES) throw new AccountImageError('tooLarge');
  const source = URL.createObjectURL(file);
  const canvas = document.createElement('canvas');
  try {
    const img = await decode(source);
    const width = img.naturalWidth || IMAGE_SIZE;
    const height = img.naturalHeight || IMAGE_SIZE;
    const { fill, crop } = layoutFor(img, width, height);
    // The badge is a circle, so the logo's diagonal (not just its sides) must fit inside it.
    const scale = (IMAGE_SIZE * FIT) / Math.hypot(crop.width, crop.height);
    const drawWidth = crop.width * scale;
    const drawHeight = crop.height * scale;
    canvas.width = IMAGE_SIZE;
    canvas.height = IMAGE_SIZE;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new AccountImageError('unreadable');
    if (fill) {
      ctx.fillStyle = `rgb(${fill.join(', ')})`;
      ctx.fillRect(0, 0, IMAGE_SIZE, IMAGE_SIZE);
    }
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(
      img,
      crop.x,
      crop.y,
      crop.width,
      crop.height,
      (IMAGE_SIZE - drawWidth) / 2,
      (IMAGE_SIZE - drawHeight) / 2,
      drawWidth,
      drawHeight,
    );
  } finally {
    URL.revokeObjectURL(source);
  }

  const webp = await toBlob(canvas, 'image/webp', 0.9);
  if (webp?.type === 'image/webp') return webp;
  const png = await toBlob(canvas, 'image/png');
  if (!png) throw new AccountImageError('unreadable');
  return png;
}

type Rgb = [number, number, number];

interface Layout {
  /** Colour painted behind the logo, or null to keep it transparent so the account colour shows. */
  fill: Rgb | null;
  /** The part of the source image that holds the logo, without its empty margins. */
  crop: { x: number; y: number; width: number; height: number };
}

/**
 * Chooses what goes behind the logo and where the logo actually is:
 * - Transparent logos get white behind them, so dark logos don't vanish on a dark account
 *   colour. Mostly light logos (e.g. white ones) stay transparent instead, on the account colour.
 * - Opaque images whose four corners share a colour (a logo on a plain square) keep that colour.
 * - Other opaque images get white, so their edges blend in instead of showing as a box.
 * Margins that are only background are trimmed so the logo can be as large as possible.
 */
function layoutFor(img: HTMLImageElement, width: number, height: number): Layout {
  const whole = { x: 0, y: 0, width, height };
  const ratio = Math.min(1, ANALYSIS_SIZE / Math.max(width, height));
  const w = Math.max(1, Math.round(width * ratio));
  const h = Math.max(1, Math.round(height * ratio));
  const sample = document.createElement('canvas');
  sample.width = w;
  sample.height = h;
  const ctx = sample.getContext('2d', { willReadFrequently: true });
  if (!ctx) return { fill: null, crop: whole };
  let data: Uint8ClampedArray;
  try {
    ctx.drawImage(img, 0, 0, w, h);
    data = ctx.getImageData(0, 0, w, h).data;
  } catch {
    // Some browsers refuse to read pixels back from certain images (e.g. SVG): use it as is.
    return { fill: null, crop: whole };
  }

  const at = (x: number, y: number) => (y * w + x) * 4;
  const near = (i: number, [r, g, b]: Rgb) =>
    Math.abs(data[i] - r) <= 24 && Math.abs(data[i + 1] - g) <= 24 && Math.abs(data[i + 2] - b) <= 24;

  let transparent = false;
  let opaque = 0;
  let light = 0;
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 250) transparent = true;
    if (data[i + 3] >= 128) {
      opaque++;
      if (luminance(data[i], data[i + 1], data[i + 2]) >= 0.75) light++;
    }
  }

  let fill: Rgb | null;
  let isBackground: (i: number) => boolean;
  if (transparent) {
    fill = opaque > 0 && light / opaque > 0.2 ? null : WHITE;
    isBackground = (i) => data[i + 3] < 20;
  } else {
    const first = at(0, 0);
    const corner: Rgb = [data[first], data[first + 1], data[first + 2]];
    const sameCorners = [at(w - 1, 0), at(0, h - 1), at(w - 1, h - 1)].every((i) => near(i, corner));
    const background = sameCorners ? corner : WHITE;
    fill = background;
    isBackground = (i) => near(i, background);
  }

  let minX = w;
  let minY = h;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (isBackground(at(x, y))) continue;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  }
  if (maxX < 0) return { fill, crop: whole };

  // Keep one sample pixel of margin so soft, anti-aliased edges aren't shaved off.
  minX = Math.max(0, minX - 1);
  minY = Math.max(0, minY - 1);
  maxX = Math.min(w - 1, maxX + 1);
  maxY = Math.min(h - 1, maxY + 1);
  const x = minX / ratio;
  const y = minY / ratio;
  return {
    fill,
    crop: {
      x,
      y,
      width: Math.min(width - x, (maxX - minX + 1) / ratio),
      height: Math.min(height - y, (maxY - minY + 1) / ratio),
    },
  };
}

/** Relative luminance (0 = black, 1 = white) of an sRGB colour. */
function luminance(r: number, g: number, b: number): number {
  const [lr, lg, lb] = [r, g, b].map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * lr + 0.7152 * lg + 0.0722 * lb;
}

function decode(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new AccountImageError('unreadable'));
    img.src = url;
  });
}

function toBlob(canvas: HTMLCanvasElement, type: string, quality?: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}

async function toBase64(blob: Blob): Promise<string> {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}
