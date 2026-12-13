// Saving a chart from the page: SVG and PNG files, text files, and an image on the clipboard. Browser only.
// An SVG drawn as an image cannot reach the page's fonts, so they are written into the file.
import sans400 from '@fontsource/public-sans/files/public-sans-latin-400-normal.woff2?url';
import sans600 from '@fontsource/public-sans/files/public-sans-latin-600-normal.woff2?url';
import serif600 from '@fontsource/source-serif-4/files/source-serif-4-latin-600-normal.woff2?url';

const FACES = [
  ['Public Sans', 400, sans400],
  ['Public Sans', 600, sans600],
  ['Source Serif 4', 600, serif600],
] as const;

async function dataUrl(url: string): Promise<string> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Font ${res.status}`);
  const blob = await res.blob();
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(r.error);
    r.readAsDataURL(blob);
  });
}

let css: Promise<string> | null = null;
/** @font-face rules with the fonts inside. If a font cannot be loaded, the file falls back to the system font. */
export const fontCss = () =>
  (css ??= Promise.all(FACES.map(async ([family, weight, url]) => `@font-face{font-family:'${family}';font-weight:${weight};src:url(${await dataUrl(url)}) format('woff2')}`))
    .then((faces) => faces.join(''))
    .catch(() => {
      css = null; // try again next time
      return '';
    }));

export function save(content: Blob | string, filename: string, type = 'text/plain') {
  const url = URL.createObjectURL(typeof content === 'string' ? new Blob([content], { type: `${type};charset=utf-8` }) : content);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/** The picture as a PNG at twice its size, or less when it is so tall that a browser would refuse the canvas. */
export async function png({ svg, w, h }: { svg: string; w: number; h: number }): Promise<Blob> {
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }));
  try {
    const img = new Image(w, h);
    img.src = url;
    await img.decode();
    const scale = Math.min(2, Math.sqrt(16_000_000 / (w * h)), 16_000 / h);
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(w * scale);
    canvas.height = Math.round(h * scale);
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('No canvas');
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
    if (!blob) throw new Error('No PNG');
    return blob;
  } finally {
    URL.revokeObjectURL(url);
  }
}

export const canCopyImage = () => typeof ClipboardItem !== 'undefined' && !!navigator.clipboard?.write;
/** Takes a promise: Safari only allows the clipboard inside the click itself, so the picture is made while it waits. */
export const copyImage = (blob: Promise<Blob>) => navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
