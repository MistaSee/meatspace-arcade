// Raster stocks for canvas-rendered backgrounds. Cache per drawing context;
// pending or unavailable images leave the game's original solid colour intact.
const stocks = new Map();

export function drawStock(context, name, x, y, width, height, opacity = .25) {
  let stock = stocks.get(name);
  if (!stock) {
    const image = new Image();
    stock = { image, ready: false, patterns: new WeakMap() };
    stocks.set(name, stock);
    image.onload = () => { stock.ready = true; };
    image.src = new URL(`materials/${name}.webp`, import.meta.url).href;
  }
  if (!stock.ready) return;
  let pattern = stock.patterns.get(context);
  if (!pattern) {
    pattern = context.createPattern(stock.image, 'repeat');
    if (!pattern) return;
    if (pattern.setTransform && typeof DOMMatrix !== 'undefined') {
      pattern.setTransform(new DOMMatrix().scale(640 / stock.image.naturalWidth));
    }
    stock.patterns.set(context, pattern);
  }
  context.save();
  context.globalAlpha *= opacity;
  context.globalCompositeOperation = 'multiply';
  context.fillStyle = pattern;
  context.fillRect(x, y, width, height);
  context.restore();
}
