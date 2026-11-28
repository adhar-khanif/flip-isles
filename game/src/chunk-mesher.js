// Turns voxels into triangles. Only faces that touch air are emitted, so the
// inside of an island costs nothing; each face is tinted by the direction it
// points so blocky terrain still has readable form without per-pixel lighting.

import * as THREE from '../vendor/three.module.min.js';
import { BLOCKS } from './blocks.js';
import { tileUv } from './block-textures.js';
import { CHUNK } from './constants.js';

// Corners are counter-clockwise seen from outside the block.
const FACES = [
  { normal: [1, 0, 0], corners: [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]], shade: 0.82, tile: 'side' },
  { normal: [-1, 0, 0], corners: [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]], shade: 0.82, tile: 'side' },
  { normal: [0, 1, 0], corners: [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]], shade: 1.0, tile: 'top' },
  { normal: [0, -1, 0], corners: [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]], shade: 0.52, tile: 'bottom' },
  { normal: [0, 0, 1], corners: [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]], shade: 0.68, tile: 'side' },
  { normal: [0, 0, -1], corners: [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]], shade: 0.72, tile: 'side' },
];

// UV per corner: bottom-left, bottom-right, top-right, top-left.
const CORNER_UV = [[0, 0], [1, 0], [1, 1], [0, 1]];
// Six vertices from the quad's four corners.
const QUAD_ORDER = [0, 1, 2, 0, 2, 3];

export function buildChunkGeometry(world, chunkX, chunkY, chunkZ) {
  const positions = [];
  const normals = [];
  const uvs = [];
  const colors = [];

  const startX = chunkX * CHUNK;
  const startY = chunkY * CHUNK;
  const startZ = chunkZ * CHUNK;
  const endX = Math.min(startX + CHUNK, world.width);
  const endY = Math.min(startY + CHUNK, world.height);
  const endZ = Math.min(startZ + CHUNK, world.depth);

  for (let y = startY; y < endY; y += 1) {
    for (let z = startZ; z < endZ; z += 1) {
      for (let x = startX; x < endX; x += 1) {
        const id = world.get(x, y, z);
        if (id === 0) continue;
        const block = BLOCKS[id];
        if (!block) continue;

        for (const face of FACES) {
          const [nx, ny, nz] = face.normal;
          if (world.get(x + nx, y + ny, z + nz) !== 0) continue;

          const rect = tileUv(block.faces[face.tile]);
          const tint = Math.min(1.3, face.shade * (1 + (block.glow ?? 0) * 0.3));

          for (const cornerIndex of QUAD_ORDER) {
            const corner = face.corners[cornerIndex];
            const uv = CORNER_UV[cornerIndex];
            positions.push(x + corner[0], y + corner[1], z + corner[2]);
            normals.push(nx, ny, nz);
            uvs.push(uv[0] === 0 ? rect.u0 : rect.u1, uv[1] === 0 ? rect.v0 : rect.v1);
            colors.push(tint, tint, tint);
          }
        }
      }
    }
  }

  if (positions.length === 0) return null;

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeBoundingSphere();
  return geometry;
}
