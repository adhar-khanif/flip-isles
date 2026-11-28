// Procedural pixel art for every block face. Drawn into one canvas atlas at
// load time, so the game ships no image files and makes no network request.

import { TILES } from './blocks.js';
import { makeRandom } from './seeded-noise.js';

export const TILE_PX = 16;
export const ATLAS_COLUMNS = 8;
export const ATLAS_ROWS = 2;

const PAINT = {
  meadow: '#74b06a',
  meadowDark: '#5c9455',
  meadowLight: '#8dc47f',
  loam: '#7d5136',
  loamDark: '#6a422b',
  loamLight: '#8f5f40',
  crag: '#6d7683',
  cragDark: '#58616d',
  cragLight: '#828b98',
  bark: '#6a4a2b',
  barkDark: '#543a22',
  barkLight: '#82603a',
  canopy: '#2f7d5b',
  canopyDark: '#246447',
  canopyLight: '#3f9a70',
  dune: '#dfc07c',
  duneDark: '#c6a566',
  duneLight: '#efd79b',
  beam: '#c08a4a',
  beamDark: '#a2703a',
  shard: '#6b3fb0',
  shardDark: '#472878',
  shardLight: '#9a6fe0',
  crystal: '#5ff2d6',
  pad: '#2f3a4a',
  padDark: '#1f2733',
  padGlow: '#3fe0ff',
};

function fill(ctx, tile, color) {
  const x = (tile % ATLAS_COLUMNS) * TILE_PX;
  const y = Math.floor(tile / ATLAS_COLUMNS) * TILE_PX;
  ctx.fillStyle = color;
  ctx.fillRect(x, y, TILE_PX, TILE_PX);
}

function dot(ctx, tile, px, py, color, w = 1, h = 1) {
  const ox = (tile % ATLAS_COLUMNS) * TILE_PX;
  const oy = Math.floor(tile / ATLAS_COLUMNS) * TILE_PX;
  ctx.fillStyle = color;
  ctx.fillRect(ox + px, oy + py, w, h);
}

function speckle(ctx, tile, random, colors, count, size = 1) {
  for (let i = 0; i < count; i += 1) {
    const color = colors[Math.floor(random() * colors.length)];
    dot(ctx, tile, Math.floor(random() * TILE_PX), Math.floor(random() * TILE_PX), color, size, size);
  }
}

function drawMeadowTop(ctx, random) {
  fill(ctx, TILES.meadowTop, PAINT.meadow);
  speckle(ctx, TILES.meadowTop, random, [PAINT.meadowDark, PAINT.meadowLight], 46);
  // Tiny four-petal flowers so the grass reads as a living surface up close.
  for (let i = 0; i < 3; i += 1) {
    const x = 2 + Math.floor(random() * 12);
    const y = 2 + Math.floor(random() * 12);
    dot(ctx, TILES.meadowTop, x, y, '#f5e27a');
    dot(ctx, TILES.meadowTop, x - 1, y, '#ffffff', 1, 1);
    dot(ctx, TILES.meadowTop, x + 1, y, '#ffffff', 1, 1);
  }
}

function drawMeadowSide(ctx, random) {
  fill(ctx, TILES.meadowSide, PAINT.loam);
  speckle(ctx, TILES.meadowSide, random, [PAINT.loamDark, PAINT.loamLight], 30);
  // Grass overhangs the soil with a ragged edge.
  for (let x = 0; x < TILE_PX; x += 1) {
    const depth = 3 + (random() > 0.6 ? 1 : 0) + (random() > 0.85 ? 1 : 0);
    dot(ctx, TILES.meadowSide, x, 0, PAINT.meadow, 1, depth);
    dot(ctx, TILES.meadowSide, x, depth - 1, PAINT.meadowDark);
  }
}

function drawLoam(ctx, random) {
  fill(ctx, TILES.loam, PAINT.loam);
  speckle(ctx, TILES.loam, random, [PAINT.loamDark, PAINT.loamLight, '#5b361f'], 52);
}

function drawCrag(ctx, random, tile) {
  fill(ctx, tile, PAINT.crag);
  speckle(ctx, tile, random, [PAINT.cragDark, PAINT.cragLight], 48);
  // A couple of hairline cracks keep large stone walls from looking flat.
  for (let i = 0; i < 2; i += 1) {
    let x = Math.floor(random() * TILE_PX);
    let y = Math.floor(random() * TILE_PX);
    for (let step = 0; step < 5; step += 1) {
      dot(ctx, tile, x, y, PAINT.cragDark);
      x += random() > 0.5 ? 1 : -1;
      y += random() > 0.4 ? 1 : 0;
      x = Math.max(0, Math.min(TILE_PX - 1, x));
      y = Math.max(0, Math.min(TILE_PX - 1, y));
    }
  }
}

function drawBarkTop(ctx, random) {
  fill(ctx, TILES.barkTop, PAINT.barkLight);
  for (let r = 2; r < 8; r += 2) {
    const color = r % 4 === 0 ? PAINT.barkDark : PAINT.bark;
    for (let a = 0; a < 16; a += 1) {
      const px = 8 + Math.round(Math.cos((a / 16) * Math.PI * 2) * r);
      const py = 8 + Math.round(Math.sin((a / 16) * Math.PI * 2) * r);
      if (px >= 0 && px < 16 && py >= 0 && py < 16) dot(ctx, TILES.barkTop, px, py, color);
    }
  }
  dot(ctx, TILES.barkTop, 7, 7, PAINT.barkDark, 2, 2);
  speckle(ctx, TILES.barkTop, random, [PAINT.barkDark], 6);
}

function drawBarkSide(ctx, random) {
  fill(ctx, TILES.barkSide, PAINT.bark);
  for (let x = 1; x < TILE_PX; x += 3) {
    dot(ctx, TILES.barkSide, x, 0, PAINT.barkDark, 1, TILE_PX);
  }
  speckle(ctx, TILES.barkSide, random, [PAINT.barkLight, PAINT.barkDark], 20);
}

function drawCanopy(ctx, random) {
  fill(ctx, TILES.canopy, PAINT.canopy);
  // Clumped leaf blobs rather than noise, so the silhouette reads as foliage.
  for (let i = 0; i < 12; i += 1) {
    const x = Math.floor(random() * 14);
    const y = Math.floor(random() * 14);
    dot(ctx, TILES.canopy, x, y, PAINT.canopyLight, 2, 2);
    dot(ctx, TILES.canopy, x + 1, y + 1, PAINT.canopyDark, 2, 2);
  }
}

function drawDune(ctx, random, tile, edge = false) {
  fill(ctx, tile, PAINT.dune);
  speckle(ctx, tile, random, [PAINT.duneDark, PAINT.duneLight], 44);
  if (edge) {
    for (let x = 0; x < TILE_PX; x += 1) {
      dot(ctx, tile, x, 0, PAINT.duneDark, 1, 2);
      dot(ctx, tile, x, TILE_PX - 1, PAINT.duneLight, 1, 1);
    }
  }
}

function drawBeam(ctx, random) {
  fill(ctx, TILES.beam, PAINT.beam);
  for (let y = 0; y < TILE_PX; y += 5) {
    dot(ctx, TILES.beam, 0, y, PAINT.beamDark, TILE_PX, 1);
  }
  // Staggered plank ends, not a grid.
  for (const [x, y] of [[5, 1], [11, 6], [3, 11]]) {
    dot(ctx, TILES.beam, x, y, PAINT.beamDark, 1, 4);
  }
  speckle(ctx, TILES.beam, random, [PAINT.beamDark], 14);
}

function drawShardstone(ctx, random) {
  fill(ctx, TILES.shardstone, PAINT.shard);
  speckle(ctx, TILES.shardstone, random, [PAINT.shardDark, PAINT.shardLight], 40);
  // Faceted crystal veins.
  for (let i = 0; i < 4; i += 1) {
    const x = 2 + Math.floor(random() * 11);
    const y = 2 + Math.floor(random() * 11);
    dot(ctx, TILES.shardstone, x, y, PAINT.crystal, 2, 2);
    dot(ctx, TILES.shardstone, x + 1, y - 1, '#b9fff2', 1, 1);
  }
}

function drawShardCore(ctx, random) {
  fill(ctx, TILES.shardCore, PAINT.shardDark);
  for (let i = 0; i < 3; i += 1) {
    const x = 3 + Math.floor(random() * 9);
    const y = 3 + Math.floor(random() * 9);
    dot(ctx, TILES.shardCore, x, y, PAINT.crystal, 2, 2);
  }
  speckle(ctx, TILES.shardCore, random, [PAINT.shardLight], 12);
}

function drawFlipSide(ctx, random) {
  fill(ctx, TILES.flipSide, PAINT.pad);
  speckle(ctx, TILES.flipSide, random, [PAINT.padDark, '#3b4a5e'], 26);
  // A glowing energy band across the side of every pad block.
  dot(ctx, TILES.flipSide, 1, 6, PAINT.padGlow, 14, 2);
  dot(ctx, TILES.flipSide, 1, 8, '#1a9fbb', 14, 1);
}

function drawFlipTop(ctx, random) {
  fill(ctx, TILES.flipTop, PAINT.padDark);
  speckle(ctx, TILES.flipTop, random, [PAINT.pad, '#38465a'], 22);
  // Ring plus two arrows pointing apart: the pad pulls the world both ways.
  const ring = [2, 3, 4, 5, 10, 11, 12, 13];
  for (const v of ring) {
    dot(ctx, TILES.flipTop, v, 3, PAINT.padGlow);
    dot(ctx, TILES.flipTop, v, 12, PAINT.padGlow);
    dot(ctx, TILES.flipTop, 3, v, PAINT.padGlow);
    dot(ctx, TILES.flipTop, 12, v, PAINT.padGlow);
  }
  dot(ctx, TILES.flipTop, 7, 5, '#bff9ff', 2, 2);
  dot(ctx, TILES.flipTop, 7, 9, '#bff9ff', 2, 2);
  dot(ctx, TILES.flipTop, 6, 6, PAINT.padGlow, 1, 1);
  dot(ctx, TILES.flipTop, 6, 9, PAINT.padGlow, 1, 1);
  dot(ctx, TILES.flipTop, 9, 6, PAINT.padGlow, 1, 1);
  dot(ctx, TILES.flipTop, 9, 9, PAINT.padGlow, 1, 1);
}

function drawPadGlow(ctx) {
  fill(ctx, TILES.padGlow, PAINT.padGlow);
  dot(ctx, TILES.padGlow, 4, 4, '#ffffff', 8, 8);
}

export function buildBlockAtlas() {
  const canvas = document.createElement('canvas');
  canvas.width = ATLAS_COLUMNS * TILE_PX;
  canvas.height = ATLAS_ROWS * TILE_PX;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  const random = makeRandom(9151);

  drawMeadowTop(ctx, random);
  drawLoam(ctx, random);
  drawCrag(ctx, random, TILES.crag);
  drawBarkTop(ctx, random);
  drawBarkSide(ctx, random);
  drawCanopy(ctx, random);
  drawDune(ctx, random, TILES.dune);
  drawBeam(ctx, random);
  drawShardstone(ctx, random);
  drawFlipSide(ctx, random);
  drawFlipTop(ctx, random);
  drawMeadowSide(ctx, random);
  drawCrag(ctx, random, TILES.cragVein);
  drawShardCore(ctx, random);
  drawDune(ctx, random, TILES.duneEdge, true);
  drawPadGlow(ctx);

  return canvas;
}

// UV rectangle of a tile inside the atlas, inset slightly so mipmaps never
// bleed a neighbouring tile into it.
export function tileUv(tile) {
  const col = tile % ATLAS_COLUMNS;
  const row = Math.floor(tile / ATLAS_COLUMNS);
  const du = 1 / ATLAS_COLUMNS;
  const dv = 1 / ATLAS_ROWS;
  const insetU = 0.35 / (ATLAS_COLUMNS * TILE_PX);
  const insetV = 0.35 / (ATLAS_ROWS * TILE_PX);
  const u0 = col * du + insetU;
  const u1 = (col + 1) * du - insetU;
  // Canvas textures flip Y, so row 0 is the top half of the image.
  const v1 = 1 - row * dv - insetV;
  const v0 = 1 - (row + 1) * dv + insetV;
  return { u0, v0, u1, v1 };
}

const previewCache = new Map();

// A crisp 32px preview of one tile, as a data: URI for the hotbar.
export function tilePreview(tile, size = 32) {
  const key = `${tile}:${size}`;
  if (previewCache.has(key)) return previewCache.get(key);
  const atlas = buildBlockAtlas();
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(
    atlas,
    (tile % ATLAS_COLUMNS) * TILE_PX,
    Math.floor(tile / ATLAS_COLUMNS) * TILE_PX,
    TILE_PX,
    TILE_PX,
    0,
    0,
    size,
    size,
  );
  const url = canvas.toDataURL('image/png');
  previewCache.set(key, url);
  return url;
}
