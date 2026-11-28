// Screenshot staging for the maker's four stills: ?shot=start|play|end&seed=N
// puts the game in a chosen scene, and window.__shotReady flips when it has
// rendered. Nothing here runs unless the shot parameter is present.

import { DEFAULT_SEED, ISLAND } from './constants.js';

export function readShotParams(search) {
  const query = new URLSearchParams(search);
  const shot = query.get('shot');
  const seedValue = Number.parseInt(query.get('seed') ?? '', 10);
  return {
    shot: shot === 'start' || shot === 'play' || shot === 'end' ? shot : null,
    seed: Number.isFinite(seedValue) ? seedValue : DEFAULT_SEED,
    flip: query.get('flip') === '1',
  };
}

function aimAt(from, target) {
  const dx = target.x - from.x;
  const dz = target.z - from.z;
  const dy = target.y - from.y;
  return {
    yaw: Math.atan2(-dx, -dz),
    pitch: Math.atan2(dy, Math.max(0.001, Math.hypot(dx, dz))),
  };
}

function eyeHeight(y, gravityDown) {
  return y + (gravityDown ? 0.62 : -0.62);
}

function stageGroundPlay(game) {
  const cx = ISLAND.centerX;
  const cz = ISLAND.centerZ;
  // Stand back from the stone arch, so the arch and its shard fill the middle
  // of the frame with terraced hills either side. These coordinates come from
  // the fixed seed: an open sight line with no tree in front.
  const x = Math.floor(cx + 11);
  const z = Math.floor(cz + 7);
  const floor = game.world.highestSolidYBelow(x, z, ISLAND.skyLevel - 12) + 1;
  const feetY = floor + 0.92;
  const target = game.features.shards[0];
  const pose = aimAt({ x: x + 0.5, y: eyeHeight(feetY, true), z: z + 0.5 }, target);

  game.setPlayerPose({
    x: x + 0.5,
    y: feetY,
    z: z + 0.5,
    yaw: pose.yaw,
    pitch: Math.max(-0.04, Math.min(0.05, pose.pitch)),
    gravityDown: true,
  });

  const bx = Math.floor(cx + 8);
  const bz = Math.floor(cz + 4);
  const buildFloor = game.world.highestSolidYBelow(bx, bz, ISLAND.skyLevel - 12) + 1;
  game.addShowcaseBuild(bx, buildFloor, bz, true);
}

function stageSkyPlay(game) {
  const cx = ISLAND.centerX;
  const cz = ISLAND.centerZ;
  // Walk the sky island's underside, facing the hanging trees and a shard.
  const x = Math.floor(cx + 11);
  const z = Math.floor(cz + 8);
  const underside = game.world.lowestSolidYAbove(x, z, ISLAND.skyLevel - 9);
  const feetY = underside - 0.92;
  const target = game.features.shards[3];
  const pose = aimAt({ x: x + 0.5, y: eyeHeight(feetY, false), z: z + 0.5 }, target);

  game.setPlayerPose({
    x: x + 0.5,
    y: feetY,
    z: z + 0.5,
    yaw: pose.yaw,
    pitch: Math.max(-0.22, Math.min(0.1, pose.pitch)),
    gravityDown: false,
  });

  const bx = Math.floor(cx + 7);
  const bz = Math.floor(cz + 11);
  const buildUnderside = game.world.lowestSolidYAbove(bx, bz, ISLAND.skyLevel - 9);
  game.addShowcaseBuild(bx, buildUnderside - 1, bz, false);
}

export function stageShot(game, params) {
  game.setShotMode(true);

  if (params.shot === 'start') {
    game.state = 'title';
    game.titleAngle = 0.55;
    game.hud.showTitle();
    return;
  }

  if (params.shot === 'play') {
    const gravityDown = !params.flip;
    game.startRun(gravityDown);
    if (gravityDown) stageGroundPlay(game);
    else stageSkyPlay(game);
    return;
  }

  if (params.shot === 'end') {
    const cx = ISLAND.centerX;
    const cz = ISLAND.centerZ;
    game.startRun(true);
    game.collectEverything();
    game.elapsed = 158;
    game.state = 'won';
    game.hud.setTimer(158);
    game.hud.showWin(158, game.shards.total, game.shards.total);
    game.setCinema(
      { x: cx + 54, y: 68, z: cz + 48 },
      { x: cx, y: 54, z: cz - 2 },
    );
  }
}
