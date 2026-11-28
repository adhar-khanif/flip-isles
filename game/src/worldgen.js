// Builds the one world Flip Isles is played in: a grassy floating ground
// island and, high above it, an upside-down sky island whose walkable surface
// is its underside. Trees, a stone arch, a hanging cave and both flip pads are
// placed from the same fixed seed, so every run is the same world.

import { BARK, CANOPY, CRAG, DUNE, FLIPSTONE, LOAM, MEADOW } from './blocks.js';
import { ISLAND } from './constants.js';
import { clamp, fbm2, makeRandom, smoothstepRange, valueNoise2 } from './seeded-noise.js';

function setIfAir(world, x, y, z, id) {
  if (world.get(x, y, z) === 0) world.set(x, y, z, id);
}

function buildGroundIsland(world, seed) {
  const { centerX: cx, centerZ: cz, groundRadius, groundBase } = ISLAND;
  for (let x = 0; x < world.width; x += 1) {
    for (let z = 0; z < world.depth; z += 1) {
      const dx = x + 0.5 - cx;
      const dz = z + 0.5 - cz;
      const radius = Math.hypot(dx, dz);
      if (radius > groundRadius + 1) continue;

      const edge = smoothstepRange(groundRadius - 10, groundRadius, radius);
      const hills = fbm2(x * 0.055, z * 0.055, seed, 3) * 4.2
        + fbm2(x * 0.15, z * 0.15, seed + 11, 2) * 1.5;
      let top = Math.round(groundBase + 3.5 - edge * 4.5 + hills * (1 - edge * 0.5));
      if (radius > groundRadius - 3.5) top = Math.min(top, groundBase + Math.round((groundRadius - radius) * 0.4));
      top = clamp(top, 18, 37);

      const jag = Math.abs(valueNoise2(x * 0.33, z * 0.33, seed + 5)) * 2.2;
      const bottom = Math.round(groundBase - 9 - (groundRadius - radius) * 0.5 - jag);
      const sandy = top <= 22 || fbm2(x * 0.2, z * 0.2, seed + 41, 2) > 0.52;

      for (let y = Math.max(3, bottom); y <= top; y += 1) {
        let id = CRAG;
        if (y === top) id = sandy ? DUNE : MEADOW;
        else if (y > top - 3) id = sandy ? DUNE : LOAM;
        world.set(x, y, z, id);
      }
    }
  }
}

const GROUND_SCAN_TO = ISLAND.skyLevel - 12;

function groundSurface(world, x, z) {
  return world.highestSolidYBelow(x, z, GROUND_SCAN_TO);
}

function growGroundTree(world, x, z) {
  const surface = groundSurface(world, x, z);
  if (surface < 0) return false;
  const trunk = 3 + Math.floor(Math.abs(valueNoise2(x * 0.4, z * 0.4, 77)) * 3);
  for (let i = 1; i <= trunk; i += 1) {
    if (world.get(x, surface + i, z) !== 0) return false;
  }
  for (let i = 1; i <= trunk; i += 1) world.set(x, surface + i, z, BARK);

  const crownY = surface + trunk;
  for (let dy = -1; dy <= 2; dy += 1) {
    const radius = dy === 2 ? 1 : 2;
    for (let ox = -radius; ox <= radius; ox += 1) {
      for (let oz = -radius; oz <= radius; oz += 1) {
        if (Math.abs(ox) === radius && Math.abs(oz) === radius && dy > 0) continue;
        setIfAir(world, x + ox, crownY + dy, z + oz, CANOPY);
      }
    }
  }
  world.set(x, crownY + 2, z, CANOPY);
  return true;
}

function scatterGroundTrees(world, seed) {
  const random = makeRandom(seed + 101);
  const planted = [];
  let attempts = 0;
  while (planted.length < 15 && attempts < 220) {
    attempts += 1;
    const angle = random() * Math.PI * 2;
    const radius = 4 + random() * 20;
    const x = Math.round(ISLAND.centerX + Math.cos(angle) * radius);
    const z = Math.round(ISLAND.centerZ + Math.sin(angle) * radius);
    const surface = groundSurface(world, x, z);
    if (surface < 23 || surface > 34) continue;
    if (planted.some((p) => Math.hypot(p.x - x, p.z - z) < 4.6)) continue;
    if (growGroundTree(world, x, z)) planted.push({ x, z, surface });
  }
  return planted;
}

// A small stone arch on the ground island, with a shard sheltered under it.
function raiseStoneArch(world, x, z) {
  const surface = groundSurface(world, x, z);
  if (surface < 0) return null;
  for (let dy = 1; dy <= 3; dy += 1) {
    world.set(x - 1, surface + dy, z, CRAG);
    world.set(x + 1, surface + dy, z, CRAG);
  }
  for (let ox = -1; ox <= 1; ox += 1) world.set(x + ox, surface + 4, z, CRAG);
  world.set(x, surface + 1, z, 0);
  return { x: x + 0.5, y: surface + 2.1, z: z + 0.5 };
}

function buildSkyIsland(world, seed) {
  const { centerX: cx, centerZ: cz, skyRadius, skyLevel } = ISLAND;
  for (let x = 0; x < world.width; x += 1) {
    for (let z = 0; z < world.depth; z += 1) {
      const dx = x + 0.5 - cx;
      const dz = z + 0.5 - cz;
      const radius = Math.hypot(dx, dz);
      if (radius > skyRadius + 1) continue;

      const edge = smoothstepRange(skyRadius - 7, skyRadius, radius);
      const bumps = fbm2(x * 0.17, z * 0.17, seed + 31, 2) * 2.0
        + fbm2(x * 0.36, z * 0.36, seed + 63, 2) * 0.9;
      // The underside wobbles like the ground island, but hangs downward.
      let bottom = Math.round(skyLevel - 1 + edge * 2 - bumps * 0.7);
      bottom = clamp(bottom, skyLevel - 3, skyLevel + 2);
      const top = Math.round(bottom + 12 - edge * 6 - Math.abs(bumps) * 0.6);
      // Stony patches break up the soil so the ceiling reads as terrain.
      const rocky = fbm2(x * 0.24, z * 0.24, seed + 77, 2) > 0.34;

      for (let y = bottom; y <= top; y += 1) {
        let id = CRAG;
        if (y === bottom) id = rocky ? CRAG : MEADOW;
        else if (y <= bottom + 2) id = rocky ? CRAG : LOAM;
        world.set(x, y, z, id);
      }
    }
  }
}

const SKY_SCAN_FROM = ISLAND.skyLevel - 9;

function skyUnderside(world, x, z) {
  return world.lowestSolidYAbove(x, z, SKY_SCAN_FROM);
}

function hangSkyTree(world, x, z) {
  const underside = skyUnderside(world, x, z);
  if (underside < 0) return false;
  const trunk = 3 + Math.floor(Math.abs(valueNoise2(x * 0.5, z * 0.5, 151)) * 3);
  for (let i = 1; i <= trunk; i += 1) {
    if (world.get(x, underside - i, z) !== 0) return false;
  }
  for (let i = 1; i <= trunk; i += 1) world.set(x, underside - i, z, BARK);

  const crownY = underside - trunk;
  for (let dy = -2; dy <= 1; dy += 1) {
    const radius = dy === -2 ? 1 : 2;
    for (let ox = -radius; ox <= radius; ox += 1) {
      for (let oz = -radius; oz <= radius; oz += 1) {
        if (Math.abs(ox) === radius && Math.abs(oz) === radius && dy < 0) continue;
        setIfAir(world, x + ox, crownY + dy, z + oz, CANOPY);
      }
    }
  }
  world.set(x, crownY - 2, z, CANOPY);
  return true;
}

function scatterSkyTrees(world, seed) {
  const random = makeRandom(seed + 211);
  const planted = [];
  let attempts = 0;
  while (planted.length < 6 && attempts < 140) {
    attempts += 1;
    const angle = random() * Math.PI * 2;
    const radius = 3 + random() * 12;
    const x = Math.round(ISLAND.centerX + Math.cos(angle) * radius);
    const z = Math.round(ISLAND.centerZ + Math.sin(angle) * radius);
    const underside = skyUnderside(world, x, z);
    if (underside < ISLAND.skyLevel - 8 || underside > ISLAND.skyLevel + 4) continue;
    if (planted.some((p) => Math.hypot(p.x - x, p.z - z) < 4.2)) continue;
    if (hangSkyTree(world, x, z)) planted.push({ x, z, underside });
  }
  return planted;
}

// A hollow scooped out of the sky island's underside: the hanging cave.
function carveSkyCave(world, x, z, radius = 3) {
  const underside = skyUnderside(world, x, z);
  if (underside < 0) return null;
  for (let ox = -radius; ox <= radius; ox += 1) {
    for (let oz = -radius; oz <= radius; oz += 1) {
      for (let oy = 1; oy <= radius + 1; oy += 1) {
        const d = Math.hypot(ox, oy * 0.9, oz);
        if (d <= radius) world.set(x + ox, underside + oy, z + oz, 0);
      }
    }
  }
  // A couple of stone ribs make the hollow read as a cave, not a bite.
  for (const ox of [-radius, radius]) {
    for (let oy = 1; oy <= 2; oy += 1) world.set(x + ox, underside + oy, z, CRAG);
  }
  return { x: x + 0.5, y: underside + 1.6, z: z + 0.5 };
}

function placeFlipPad(world, x, z, fromTop) {
  if (fromTop) {
    const surface = groundSurface(world, x, z);
    if (surface < 0) return null;
    world.set(x, surface, z, FLIPSTONE);
    return { x: x + 0.5, y: surface + 1, z: z + 0.5 };
  }
  const underside = skyUnderside(world, x, z);
  if (underside < 0) return null;
  world.set(x, underside, z, FLIPSTONE);
  return { x: x + 0.5, y: underside, z: z + 0.5 };
}

export function generateWorld(world, seed) {
  buildGroundIsland(world, seed);
  const groundTrees = scatterGroundTrees(world, seed);
  buildSkyIsland(world, seed);
  const skyTrees = scatterSkyTrees(world, seed);

  const cx = Math.round(ISLAND.centerX);
  const cz = Math.round(ISLAND.centerZ);

  const archSpot = raiseStoneArch(world, cx + 15, cz - 6);
  const caveSpot = carveSkyCave(world, cx - 9, cz + 7, 3);

  const groundPad = placeFlipPad(world, cx + 7, cz + 4, true);
  const skyPad = placeFlipPad(world, cx - 6, cz - 7, false);

  const groundShardSpots = [
    { x: cx + 20 + 0.5, z: cz + 9 + 0.5 },
    { x: cx - 13 + 0.5, z: cz + 12 + 0.5 },
    { x: cx + 3 + 0.5, z: cz - 16 + 0.5 },
  ];
  const shards = [];

  const shardHeight = (x, z) => groundSurface(world, x, z) + 1.25;
  shards.push({ x: archSpot?.x ?? cx + 15.5, y: archSpot?.y ?? shardHeight(cx + 15, cz - 6), z: archSpot?.z ?? cz - 5.5, island: 'ground' });
  shards.push({ x: groundShardSpots[0].x, y: shardHeight(cx + 20, cz + 9), z: groundShardSpots[0].z, island: 'ground' });
  shards.push({ x: groundShardSpots[1].x, y: shardHeight(cx - 13, cz + 12), z: groundShardSpots[1].z, island: 'ground' });

  const skyLowest = (x, z) => skyUnderside(world, x, z) - 1.15;
  shards.push({ x: cx + 4.5, y: skyLowest(cx + 4, cz + 3), z: cz + 3.5, island: 'sky' });
  shards.push({ x: cx - 14.5, y: skyLowest(cx - 14, cz + 1), z: cz + 1.5, island: 'sky' });
  shards.push({ x: caveSpot?.x ?? cx - 8.5, y: caveSpot?.y ?? skyLowest(cx - 9, cz + 7), z: caveSpot?.z ?? cz + 7.5, island: 'sky' });

  const groundSpawnY = world.highestSolidYBelow(cx, cz, ISLAND.skyLevel - 12) + 1 + 0.9;
  const skyUnderY = skyUnderside(world, cx + 2, cz + 2);
  const skySpawnY = skyUnderY - 0.9;

  return {
    shards,
    pads: { ground: groundPad, sky: skyPad },
    spawns: {
      ground: { x: cx + 0.5, y: groundSpawnY, z: cz + 0.5, yaw: 0.4 },
      sky: { x: cx + 2.5, y: skySpawnY, z: cz + 2.5, yaw: Math.PI * 0.8 },
    },
    trees: { ground: groundTrees, sky: skyTrees },
  };
}
