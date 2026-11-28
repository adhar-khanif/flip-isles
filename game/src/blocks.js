// The nine block kinds Flip Isles is built from. No block takes Minecraft's
// names or textures: each one is drawn from scratch in block-textures.js.

export const AIR = 0;

export const MEADOW = 1;
export const LOAM = 2;
export const CRAG = 3;
export const BARK = 4;
export const CANOPY = 5;
export const DUNE = 6;
export const BEAM = 7;
export const SHARDSTONE = 8;
export const FLIPSTONE = 9;

// Atlas tile indices (see block-textures.js: 8 columns by 2 rows of 16px tiles).
export const TILES = {
  meadowTop: 0,
  loam: 1,
  crag: 2,
  barkTop: 3,
  barkSide: 4,
  canopy: 5,
  dune: 6,
  beam: 7,
  shardstone: 8,
  flipSide: 9,
  flipTop: 10,
  meadowSide: 11,
  cragVein: 12,
  shardCore: 13,
  duneEdge: 14,
  padGlow: 15,
};

/**
 * faces: the atlas tile on each axis. `side` covers +X/-X/+Z/-Z.
 * swatch: flat fallback colour for UI and particles.
 * glow: the block is self-lit, so HUD previews and particles tint brighter.
 */
export const BLOCKS = [
  null,
  // The bottom face is meadow too: the sky island is walked on its underside.
  { id: MEADOW, name: 'Meadow', faces: { top: TILES.meadowTop, side: TILES.meadowSide, bottom: TILES.meadowTop }, swatch: '#74b06a', glow: 0 },
  { id: LOAM, name: 'Loam', faces: { top: TILES.loam, side: TILES.loam, bottom: TILES.loam }, swatch: '#7d5136', glow: 0 },
  { id: CRAG, name: 'Crag', faces: { top: TILES.crag, side: TILES.crag, bottom: TILES.crag }, swatch: '#6d7683', glow: 0 },
  { id: BARK, name: 'Bark', faces: { top: TILES.barkTop, side: TILES.barkSide, bottom: TILES.barkTop }, swatch: '#6a4a2b', glow: 0 },
  { id: CANOPY, name: 'Canopy', faces: { top: TILES.canopy, side: TILES.canopy, bottom: TILES.canopy }, swatch: '#2f7d5b', glow: 0 },
  { id: DUNE, name: 'Dune', faces: { top: TILES.dune, side: TILES.duneEdge, bottom: TILES.dune }, swatch: '#dfc07c', glow: 0 },
  { id: BEAM, name: 'Beam', faces: { top: TILES.beam, side: TILES.beam, bottom: TILES.beam }, swatch: '#c08a4a', glow: 0 },
  { id: SHARDSTONE, name: 'Shardstone', faces: { top: TILES.shardstone, side: TILES.shardstone, bottom: TILES.shardCore }, swatch: '#6b3fb0', glow: 1 },
  { id: FLIPSTONE, name: 'Flipstone', faces: { top: TILES.flipTop, side: TILES.flipSide, bottom: TILES.flipTop }, swatch: '#2f3a4a', glow: 1 },
];

// The hotbar order: number keys 1..9 pick these in turn.
export const HOTBAR = [MEADOW, LOAM, CRAG, BARK, CANOPY, DUNE, BEAM, SHARDSTONE, FLIPSTONE];

export function isSolid(id) {
  return id !== AIR;
}

export function blockName(id) {
  return BLOCKS[id]?.name ?? 'Air';
}

export function blockSwatch(id) {
  return BLOCKS[id]?.swatch ?? '#999999';
}

export function blockGlow(id) {
  return BLOCKS[id]?.glow ?? 0;
}
