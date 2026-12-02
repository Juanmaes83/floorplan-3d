(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.FloorPlanPdfRevisionCompare = api;
})(globalThis, function () {
  'use strict';
  const TILE = 4;
  const MAX_SIDE = 1600;
  const MIN_DELTA = 48;
  const MIN_PIXELS = 3;
  const NEARBY = 2;
  const METHOD = 'visible-ink-v1';

  function sameFrame(a, b) {
    return a.rotate === b.rotate && a.userUnit === b.userUnit && a.view.every((v, i) => Math.abs(v - b.view[i]) < 1e-6);
  }

  function differences(before, after, width, height) {
    const cols = Math.ceil(width / TILE), rows = Math.ceil(height / TILE);
    const added = new Uint8Array(cols * rows), removed = new Uint8Array(cols * rows);
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const at = (y * width + x) * 4;
        const delta = (before[at] - after[at]) * .2126
          + (before[at+1] - after[at+1]) * .7152 + (before[at+2] - after[at+2]) * .0722;
        const tile = Math.floor(y / TILE) * cols + Math.floor(x / TILE);
        if (delta >= MIN_DELTA) added[tile]++;
        if (delta <= -MIN_DELTA) removed[tile]++;
      }
    }
    const changed = [];
    for (let i = 0; i < added.length; i++) {
      added[i] = Number(added[i] >= MIN_PIXELS);
      removed[i] = Number(removed[i] >= MIN_PIXELS);
      if (added[i] || removed[i]) changed.push(i);
    }
    return {cols, rows, added, removed, changed};
  }

  function affected(diff, size, width, height, measurements, makeCanvas) {
    if (!diff.changed.length || !measurements.length) return [];
    const mask = makeCanvas(diff.cols, diff.rows);
    const ctx = mask.getContext('2d', {willReadFrequently:true});
    const scaleX = width / TILE / size[0], scaleY = height / TILE / size[1];
    ctx.lineWidth = 2 * NEARBY;
    ctx.lineCap = ctx.lineJoin = 'round';
    return measurements.filter(m => {
      ctx.setTransform(1,0,0,1,0,0);
      ctx.clearRect(0,0,mask.width,mask.height);
      ctx.setTransform(scaleX,0,0,scaleY,0,0);
      ctx.beginPath();
      if (m.kind === 'count') {
        for (const [x,y] of m.points) {
          ctx.moveTo(x + NEARBY,y);
          ctx.arc(x,y,NEARBY,0,2*Math.PI);
        }
        ctx.fill();
      } else {
        for (const ring of [m.points,...m.holes]) {
          ctx.moveTo(...ring[0]);
          for (const point of ring.slice(1)) ctx.lineTo(...point);
          if (m.kind === 'area') ctx.closePath();
        }
        if (m.kind === 'area') ctx.fill('evenodd');
        ctx.stroke();
      }
      const pixels = ctx.getImageData(0,0,mask.width,mask.height).data;
      return diff.changed.some(i => pixels[i*4+3] > 0);
    }).map(m => m.id);
  }

  return {TILE, MAX_SIDE, METHOD, sameFrame, differences, affected};
});
