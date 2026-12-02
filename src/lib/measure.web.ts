// Browsers don't report laid-out lines to React Native Web, so measure the sample with a canvas:
// its average character width in the page's own font gives characters per line.
declare const document: { createElement(tag: 'canvas'): { getContext(kind: '2d'): { font: string; measureText(t: string): { width: number } } } };

const WRAP_LOSS = 0.94; // whole words wrap, so lines end a little short of full

export function measureCharsPerLine(sample: string, font: string, size: number, width: number): number | null {
  const ctx = document.createElement('canvas').getContext('2d');
  ctx.font = `${size}px ${font}`;
  const avg = ctx.measureText(sample).width / sample.length;
  return avg > 0 ? (width / avg) * WRAP_LOSS : null;
}
