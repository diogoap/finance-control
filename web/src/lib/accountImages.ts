import api from './api';

// Uploaded account logos sit behind the API's header-based login, so a plain
// <img src="/api/..."> can't load them. Each image is fetched once through the
// API client and kept as an object URL for the rest of the session.

/** Side of the square image sent to the server (sharp at the largest size shown, 44px at 3x). */
const IMAGE_SIZE = 128;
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
 * Crops the picked file to a centred square and shrinks it to 128x128 WebP (PNG where the
 * browser can't encode WebP). Anything the browser can open works, including SVG and phone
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
    const side = Math.min(width, height);
    canvas.width = IMAGE_SIZE;
    canvas.height = IMAGE_SIZE;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new AccountImageError('unreadable');
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, (width - side) / 2, (height - side) / 2, side, side, 0, 0, IMAGE_SIZE, IMAGE_SIZE);
  } finally {
    URL.revokeObjectURL(source);
  }

  const webp = await toBlob(canvas, 'image/webp', 0.9);
  if (webp?.type === 'image/webp') return webp;
  const png = await toBlob(canvas, 'image/png');
  if (!png) throw new AccountImageError('unreadable');
  return png;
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
