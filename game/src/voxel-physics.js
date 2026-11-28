// Body-versus-voxel collision. The player is an axis-aligned box; the world is
// unit cubes, so each axis is resolved on its own with sub-stepping, which
// keeps terminal-velocity falls from tunnelling through an island.

const SKIN = 0.001;

function overlapsSolid(world, cx, cy, cz, halfWidth, halfHeight) {
  const minX = Math.floor(cx - halfWidth + SKIN);
  const maxX = Math.floor(cx + halfWidth - SKIN);
  const minY = Math.floor(cy - halfHeight + SKIN);
  const maxY = Math.floor(cy + halfHeight - SKIN);
  const minZ = Math.floor(cz - halfWidth + SKIN);
  const maxZ = Math.floor(cz + halfWidth - SKIN);

  for (let y = minY; y <= maxY; y += 1) {
    for (let z = minZ; z <= maxZ; z += 1) {
      for (let x = minX; x <= maxX; x += 1) {
        if (world.isSolidAt(x, y, z)) return true;
      }
    }
  }
  return false;
}

export function bodyOverlapsBlock(world, position, halfWidth, height, bx, by, bz) {
  const minX = position.x - halfWidth;
  const maxX = position.x + halfWidth;
  const minY = position.y - height / 2;
  const maxY = position.y + height / 2;
  const minZ = position.z - halfWidth;
  const maxZ = position.z + halfWidth;
  return maxX > bx && minX < bx + 1 && maxY > by && minY < by + 1 && maxZ > bz && minZ < bz + 1;
}

/**
 * Moves the body by velocity * dt and resolves collisions.
 * gs is the player's up direction (+1 while gravity pulls down, -1 while up).
 * Returns { hitBelow, hitAbove } in world terms.
 */
export function moveBody(world, position, velocity, dt, halfWidth, height, gs, grounded, stepHeight = 1.02) {
  const halfHeight = height / 2;
  const dx = velocity.x * dt;
  const dy = velocity.y * dt;
  const dz = velocity.z * dt;
  const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy), Math.abs(dz)) / 0.2));
  const stepX = dx / steps;
  const stepY = dy / steps;
  const stepZ = dz / steps;

  let hitBelow = false;
  let hitAbove = false;

  for (let step = 0; step < steps; step += 1) {
    if (stepX !== 0) {
      position.x += stepX;
      if (overlapsSolid(world, position.x, position.y, position.z, halfWidth, halfHeight)) {
        const lifted = tryStep(world, position, halfWidth, halfHeight, gs, grounded, stepHeight);
        if (!lifted) {
          position.x -= stepX;
          velocity.x = 0;
        }
      }
    }

    if (stepZ !== 0) {
      position.z += stepZ;
      if (overlapsSolid(world, position.x, position.y, position.z, halfWidth, halfHeight)) {
        const lifted = tryStep(world, position, halfWidth, halfHeight, gs, grounded, stepHeight);
        if (!lifted) {
          position.z -= stepZ;
          velocity.z = 0;
        }
      }
    }

    if (stepY !== 0) {
      position.y += stepY;
      if (overlapsSolid(world, position.x, position.y, position.z, halfWidth, halfHeight)) {
        position.y -= stepY;
        if (stepY < 0) hitBelow = true;
        else hitAbove = true;
        velocity.y = 0;
      }
    }
  }

  return { hitBelow, hitAbove };
}

// Walk up a single block instead of stopping dead at every hill.
function tryStep(world, position, halfWidth, halfHeight, gs, grounded, stepHeight) {
  if (!grounded || stepHeight <= 0) return false;
  const before = position.y;
  position.y += gs * stepHeight;
  if (!overlapsSolid(world, position.x, position.y, position.z, halfWidth, halfHeight)) return true;
  position.y = before;
  return false;
}

// Distance to the first solid voxel along a ray, used by the block picker.
export function firstSolidAlongRay(world, origin, direction, maxDistance) {
  let x = Math.floor(origin.x);
  let y = Math.floor(origin.y);
  let z = Math.floor(origin.z);
  const stepX = Math.sign(direction.x);
  const stepY = Math.sign(direction.y);
  const stepZ = Math.sign(direction.z);
  const tDeltaX = stepX === 0 ? Infinity : Math.abs(1 / direction.x);
  const tDeltaY = stepY === 0 ? Infinity : Math.abs(1 / direction.y);
  const tDeltaZ = stepZ === 0 ? Infinity : Math.abs(1 / direction.z);

  const boundary = (cell, dir) => (dir > 0 ? cell + 1 : cell);
  let tMaxX = stepX === 0 ? Infinity : Math.abs((boundary(x, stepX) - origin.x) / direction.x);
  let tMaxY = stepY === 0 ? Infinity : Math.abs((boundary(y, stepY) - origin.y) / direction.y);
  let tMaxZ = stepZ === 0 ? Infinity : Math.abs((boundary(z, stepZ) - origin.z) / direction.z);

  let normal = [0, 0, 0];
  let distance = 0;
  for (let guard = 0; guard < 256; guard += 1) {
    if (world.isSolidAt(x, y, z)) return { x, y, z, normal, distance };
    if (tMaxX < tMaxY && tMaxX < tMaxZ) {
      x += stepX;
      distance = tMaxX;
      tMaxX += tDeltaX;
      normal = [-stepX, 0, 0];
    } else if (tMaxY < tMaxZ) {
      y += stepY;
      distance = tMaxY;
      tMaxY += tDeltaY;
      normal = [0, -stepY, 0];
    } else {
      z += stepZ;
      distance = tMaxZ;
      tMaxZ += tDeltaZ;
      normal = [0, 0, -stepZ];
    }
    if (distance > maxDistance) return null;
  }
  return null;
}
