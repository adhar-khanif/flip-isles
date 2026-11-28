// The voxel grid: a flat byte array, plus the queries the rest of the game
// needs. Generation lives in worldgen.js; meshing in chunk-mesher.js.

import { AIR } from './blocks.js';
import { WORLD_X, WORLD_Y, WORLD_Z } from './constants.js';

export class World {
  constructor(width = WORLD_X, height = WORLD_Y, depth = WORLD_Z) {
    this.width = width;
    this.height = height;
    this.depth = depth;
    this.blocks = new Uint8Array(width * height * depth);
  }

  index(x, y, z) {
    return (y * this.depth + z) * this.width + x;
  }

  inside(x, y, z) {
    return x >= 0 && y >= 0 && z >= 0 && x < this.width && y < this.height && z < this.depth;
  }

  get(x, y, z) {
    if (!this.inside(x, y, z)) return AIR;
    return this.blocks[this.index(x, y, z)];
  }

  set(x, y, z, id) {
    if (!this.inside(x, y, z)) return false;
    const i = this.index(x, y, z);
    if (this.blocks[i] === id) return false;
    this.blocks[i] = id;
    return true;
  }

  isSolidAt(x, y, z) {
    return this.get(Math.floor(x), Math.floor(y), Math.floor(z)) !== AIR;
  }

  // Highest solid block in a column, or -1 for an empty column.
  highestSolidY(x, z) {
    return this.highestSolidYBelow(x, z, this.height - 1);
  }

  // Highest solid block at or below maxY: how the ground island's surface is
  // found once the sky island shares the same column above it.
  highestSolidYBelow(x, z, maxY) {
    const bx = Math.floor(x);
    const bz = Math.floor(z);
    for (let y = Math.min(this.height - 1, Math.floor(maxY)); y >= 0; y -= 1) {
      if (this.get(bx, y, bz) !== AIR) return y;
    }
    return -1;
  }

  // Lowest solid block in a column, or -1 for an empty column.
  lowestSolidY(x, z) {
    return this.lowestSolidYAbove(x, z, 0);
  }

  // Lowest solid block at or above minY. This is how the sky island's
  // underside is found: the ground island sits in the same column below it.
  lowestSolidYAbove(x, z, minY) {
    const bx = Math.floor(x);
    const bz = Math.floor(z);
    for (let y = Math.max(0, Math.floor(minY)); y < this.height; y += 1) {
      if (this.get(bx, y, bz) !== AIR) return y;
    }
    return -1;
  }

  countSolid() {
    let total = 0;
    for (let i = 0; i < this.blocks.length; i += 1) {
      if (this.blocks[i] !== AIR) total += 1;
    }
    return total;
  }
}
