// Flip Isles — shared tuning constants.
// One world, one seed: every run generates the same two islands.

export const DEFAULT_SEED = 7;

export const WORLD_X = 80;
export const WORLD_Y = 112;
export const WORLD_Z = 80;
export const CHUNK = 16;

export const ISLAND = {
  centerX: WORLD_X / 2,
  centerZ: WORLD_Z / 2,
  groundRadius: 30,
  groundBase: 24,
  skyRadius: 19,
  skyLevel: 70,
};

export const PLAYER = {
  halfWidth: 0.3,
  height: 1.8,
  eyeOffset: 0.62,
  walkSpeed: 4.6,
  jumpSpeed: 7.4,
  gravity: 26,
  maxFallSpeed: 34,
  reach: 7,
  respawnGrace: 1.2,
};

export const START = { hearts: 3, shardTotal: 6 };

export const COLORS = {
  skyHorizon: 0x6a7fb5,
  skyZenith: 0x0e1830,
  fog: 0x5a6f9f,
  shard: 0x5ff2d6,
  shardDeep: 0xa46cff,
  pad: 0x3fe0ff,
};
