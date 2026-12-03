import test from 'node:test';
import assert from 'node:assert/strict';
import { drawStock } from '../public/shared/stock.js';

const images = [];
globalThis.Image = class {
  naturalWidth = 1280;
  constructor() { images.push(this); }
};
globalThis.DOMMatrix = class { scale(value) { this.factor = value; return this; } };
function context() {
  return {
    globalAlpha: .8, globalCompositeOperation: 'source-over', fillStyle: 'yellow',
    fills: [], patterns: [],
    createPattern(image, repeat) {
      const pattern = { image, repeat, setTransform(matrix) { this.scale = matrix.factor; } };
      this.patterns.push(pattern); return pattern;
    },
    save() { this.saved = [this.globalAlpha, this.globalCompositeOperation, this.fillStyle]; },
    fillRect(...box) { this.fills.push({ box, alpha: this.globalAlpha, composite: this.globalCompositeOperation }); },
    restore() { [this.globalAlpha, this.globalCompositeOperation, this.fillStyle] = this.saved; }
  };
}

test('pending or unavailable stock leaves the original canvas and state intact', () => {
  const ctx = context();
  drawStock(ctx, 'pending', 0, 0, 320, 600);
  drawStock(ctx, 'pending', 0, 0, 320, 600);
  assert.equal(ctx.fills.length, 0);
  assert.equal(ctx.patterns.length, 0);
  assert.equal(images.length, 1);
  assert.equal(ctx.globalAlpha, .8);
  assert.match(images[0].src, /shared\/materials\/pending\.webp$/);
});

test('loaded stock tiles once per context and restores gameplay drawing state', () => {
  const ctx = context();
  drawStock(ctx, 'loaded', 4, 8, 320, 600, .5);
  images.at(-1).onload();
  drawStock(ctx, 'loaded', 4, 8, 320, 600, .5);
  drawStock(ctx, 'loaded', 4, 8, 320, 600, .5);
  assert.equal(ctx.patterns.length, 1);
  assert.equal(ctx.patterns[0].scale, .5);
  assert.deepEqual(ctx.fills[0], { box: [4, 8, 320, 600], alpha: .4, composite: 'multiply' });
  assert.equal(ctx.globalAlpha, .8);
  assert.equal(ctx.globalCompositeOperation, 'source-over');
  assert.equal(ctx.fillStyle, 'yellow');
  const other = context();
  drawStock(other, 'loaded', 0, 0, 10, 10);
  assert.equal(other.patterns.length, 1);
  assert.notEqual(ctx.patterns[0], other.patterns[0]);
});

test('a context that cannot create a pattern retains its solid fallback', () => {
  const ctx = context(); ctx.createPattern = () => null;
  drawStock(ctx, 'loaded', 0, 0, 10, 10);
  assert.equal(ctx.fills.length, 0);
  assert.equal(ctx.globalCompositeOperation, 'source-over');
});
