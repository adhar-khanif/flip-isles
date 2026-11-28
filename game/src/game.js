// Flip Isles' game loop and rules. It owns the world, the player, the shards
// and the run state, and wires input, audio and HUD together.

import * as THREE from '../vendor/three.module.min.js';
import { BLOCKS, FLIPSTONE, HOTBAR, blockSwatch } from './blocks.js';
import { BreakParticles } from './break-particles.js';
import { DEFAULT_SEED, ISLAND, PLAYER, START, WORLD_X, WORLD_Y, WORLD_Z } from './constants.js';
import { Hud } from './hud.js';
import { InputController } from './input.js';
import { Player } from './player.js';
import { ShardHunt } from './shard-hunt.js';
import { SynthAudio } from './synth-audio.js';
import { VoxelScene } from './scene.js';
import { World } from './world.js';
import { generateWorld } from './worldgen.js';
import { firstSolidAlongRay, bodyOverlapsBlock } from './voxel-physics.js';

export class Game {
  constructor(canvas, seed = DEFAULT_SEED) {
    this.seed = seed;
    this.state = 'title';
    this.shotMode = false;
    this.shotReady = false;
    this.cinema = null;
    this.elapsed = 0;
    this.hearts = START.hearts;
    this.selectedSlot = 0;
    this.padCooldown = 0;
    this.frames = 0;
    this.titleAngle = 0;
    this.lastTime = 0;
    this.running = false;
    this.targetBlock = null;

    this.scene = new VoxelScene(canvas);
    this.hud = new Hud();
    this.audio = new SynthAudio();
    this.input = new InputController(canvas);
    this.particles = new BreakParticles(this.scene.scene);
    this.world = new World();
    this.player = new Player(this.world, this.scene.camera);

    this.buildWorld();
    this.bindInput();

    this.hud.setSelected(0);
    this.hud.setGravity(true);
    this.hud.setHearts(START.hearts);
    this.hud.setShards(0, this.shards.total);
    this.hud.showTitle();
    this.lookCameraAt(new THREE.Vector3(ISLAND.centerX, 50, ISLAND.centerZ));

    this.loop = this.loop.bind(this);
  }

  buildWorld() {
    if (this.shards) this.shards.dispose();
    this.world = new World();
    this.features = generateWorld(this.world, this.seed);
    this.player.world = this.world;
    this.scene.attachWorld(this.world);
    this.scene.rebuildAll();
    this.shards = new ShardHunt(this.scene.scene, this.features.shards);
    this.particles.clear();
    this.targetBlock = null;
  }

  bindInput() {
    this.input.onBreak = () => this.mineBlock();
    this.input.onPlace = () => this.buildBlock();
    this.input.onFlip = () => {
      if (this.state === 'playing') this.flipGravity();
    };
    this.input.onRestart = () => this.restart();
    this.input.onSelect = (index) => this.selectSlot(index);
    this.input.onLockChange = (locked) => {
      if (this.state === 'playing' && !this.shotMode) this.hud.showPause(!locked);
    };

    this.hud.onStart = () => this.begin();
    this.hud.onRestart = () => this.restart();
    this.hud.onSlot = (index) => this.selectSlot(index);

    this.scene.renderer.domElement.addEventListener('mousedown', () => {
      if (this.state === 'playing' && !this.input.locked && !this.shotMode) {
        this.audio.unlock();
        this.input.requestLock();
      }
    });
  }

  start() {
    this.running = true;
    this.lastTime = performance.now();
    requestAnimationFrame(this.loop);
  }

  loop(now) {
    if (!this.running) return;
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;
    this.frames += 1;
    requestAnimationFrame(this.loop);

    this.update(dt);
    this.scene.render(dt);

    if (this.frames === 2) this.hud.hideLoading();
    if (this.shotMode && !this.shotReady && this.frames >= 5) {
      this.shotReady = true;
      window.__shotReady = true;
    }
  }

  begin() {
    this.audio.unlock();
    this.audio.click();
    this.startRun(true);
    this.input.enabled = true;
    this.input.requestLock();
  }

  startRun(gravityDown = true) {
    this.hearts = START.hearts;
    this.elapsed = 0;
    this.state = 'playing';
    this.selectedSlot = 0;
    this.padCooldown = 0;
    this.targetBlock = null;
    this.shards.reset();
    this.particles.clear();
    this.scene.highlightBlock(null);
    this.player.reset(this.features.spawns[gravityDown ? 'ground' : 'sky'], gravityDown);
    this.player.syncCamera();
    this.hud.showPlaying();
    this.hud.showPause(false);
    this.hud.setHearts(this.hearts);
    this.hud.setShards(0, this.shards.total);
    this.hud.setGravity(gravityDown);
    this.hud.setTimer(0);
    this.hud.setSelected(0);
  }

  restart() {
    this.audio.unlock();
    this.audio.click();
    this.buildWorld();
    this.startRun(true);
    this.input.clearKeys();
    this.input.enabled = true;
    if (!this.shotMode) this.input.requestLock();
  }

  selectSlot(index) {
    if (index < 0 || index >= HOTBAR.length) return;
    this.selectedSlot = index;
    this.hud.setSelected(index);
    this.audio.unlock();
    this.audio.click();
  }

  flipGravity() {
    this.player.flipGravity();
    this.audio.flipGravity();
    this.hud.setGravity(this.player.gravityDown);
    this.padCooldown = 1.15;
  }

  pickBlock() {
    const eye = this.player.eyePosition;
    const forward = this.player.forward;
    return firstSolidAlongRay(this.world, eye, forward, PLAYER.reach);
  }

  mineBlock() {
    if (this.state !== 'playing') return;
    const hit = this.targetBlock;
    if (!hit) return;
    const id = this.world.get(hit.x, hit.y, hit.z);
    if (id === 0) return;
    this.world.set(hit.x, hit.y, hit.z, 0);
    this.scene.rebuildAt(hit.x, hit.y, hit.z);
    this.particles.spawn(hit.x + 0.5, hit.y + 0.5, hit.z + 0.5, blockSwatch(id), this.player.gs, 16);
    this.audio.breakBlock(id);
    this.targetBlock = this.pickBlock();
  }

  buildBlock() {
    if (this.state !== 'playing') return;
    const hit = this.targetBlock;
    if (!hit) return;
    const [nx, ny, nz] = hit.normal;
    const x = hit.x + nx;
    const y = hit.y + ny;
    const z = hit.z + nz;
    if (!this.world.inside(x, y, z)) return;
    if (this.world.get(x, y, z) !== 0) return;
    if (bodyOverlapsBlock(this.world, this.player.position, PLAYER.halfWidth, PLAYER.height, x, y, z)) return;
    const id = HOTBAR[this.selectedSlot];
    this.world.set(x, y, z, id);
    this.scene.rebuildAt(x, y, z);
    this.audio.placeBlock(id);
    this.particles.spawn(x + 0.5, y + 0.5, z + 0.5, blockSwatch(id), this.player.gs, 5);
    this.targetBlock = this.pickBlock();
  }

  takeDamage() {
    if (this.player.grace > 0) return;
    this.hearts -= 1;
    this.hud.setHearts(this.hearts);
    this.hud.flashDamage();
    this.audio.hurt();
    if (this.hearts <= 0) {
      this.sufferLoss();
      return;
    }
    const gravityDown = this.player.gravityDown;
    this.player.reset(this.features.spawns[gravityDown ? 'ground' : 'sky'], gravityDown);
    this.player.syncCamera();
  }

  checkVoid() {
    const p = this.player.position;
    if (p.y < 2 || p.y > WORLD_Y - 2 || p.x < 1 || p.x > WORLD_X - 1 || p.z < 1 || p.z > WORLD_Z - 1) {
      this.takeDamage();
    }
  }

  winRun() {
    if (this.state !== 'playing') return;
    this.state = 'won';
    this.hud.showWin(this.elapsed, this.shards.collected, this.shards.total);
    this.audio.win();
    this.input.enabled = false;
    this.scene.highlightBlock(null);
    if (!this.shotMode) this.input.releaseLock();
  }

  sufferLoss() {
    this.state = 'lost';
    this.hud.showGameOver(this.shards.collected, this.shards.total);
    this.audio.lose();
    this.input.enabled = false;
    this.scene.highlightBlock(null);
    if (!this.shotMode) this.input.releaseLock();
  }

  update(dt) {
    const simActive = this.state === 'playing' && (this.shotMode || this.input.locked);

    if (simActive) {
      this.elapsed += dt;
      this.player.update(dt, this.input);
      this.shards.update(dt, this.scene.camera, this.player.gs);
      this.particles.update(dt, this.player.gs);
      this.padCooldown = Math.max(0, this.padCooldown - dt);

      this.checkVoid();
      if (this.state !== 'playing') return;

      if (this.player.grounded && this.padCooldown === 0 && this.player.standingBlock() === FLIPSTONE) {
        this.flipGravity();
      }

      this.targetBlock = this.pickBlock();
      this.scene.highlightBlock(this.targetBlock);

      const picked = this.shards.collect(this.player.position);
      if (picked >= 0) {
        this.audio.collectShard();
        this.hud.setShards(this.shards.collected, this.shards.total);
      }
      if (this.shards.collected === this.shards.total) this.winRun();

      this.hud.setTimer(this.elapsed);
      this.updateCompass();
    } else {
      this.particles.update(dt, this.player.gs);
      this.shards.update(dt, this.scene.camera, this.player.gs);
      this.modelessCamera(dt);
      this.hud.setCompass(null, 0);
      this.scene.highlightBlock(null);
    }
  }

  modelessCamera(dt) {
    if (this.cinema) {
      this.scene.camera.up.set(0, 1, 0);
      this.scene.camera.position.copy(this.cinema.position);
      this.lookCameraAt(this.cinema.target);
      return;
    }
    if (this.state !== 'title') return;
    this.titleAngle += dt * 0.055;
    const cx = ISLAND.centerX;
    const cz = ISLAND.centerZ;
    const radius = 80;
    this.scene.camera.up.set(0, 1, 0);
    this.scene.camera.position.set(
      cx + Math.cos(this.titleAngle) * radius,
      76 + Math.sin(this.titleAngle * 0.7) * 4,
      cz + Math.sin(this.titleAngle) * radius,
    );
    // Aim left of the islands so the title panel leaves them room on the right.
    this.lookCameraAt(new THREE.Vector3(cx - 14, 54, cz));
  }

  lookCameraAt(target) {
    this.scene.camera.lookAt(target);
  }

  updateCompass() {
    const nearest = this.shards.nearest(this.player.position);
    if (!nearest) {
      this.hud.setCompass(null, 0);
      return;
    }
    const eye = this.player.eyePosition;
    const site = nearest.entry.site;
    const to = new THREE.Vector3(site.x - eye.x, 0, site.z - eye.z);
    if (to.lengthSq() < 0.0001) {
      this.hud.setCompass(0, nearest.distance);
      return;
    }
    to.normalize();
    const { forward, right } = this.player.compassBasis();
    const angle = Math.atan2(to.dot(right), to.dot(forward));
    this.hud.setCompass(angle, nearest.distance);
  }

  // --- hooks used by shot staging -----------------------------------------

  setShotMode(on) {
    this.shotMode = on;
    this.input.enabled = false;
    window.__shotReady = false;
  }

  setPlayerPose({ x, y, z, yaw = 0, pitch = 0, gravityDown = true }) {
    this.player.position.set(x, y, z);
    this.player.velocity.set(0, 0, 0);
    this.player.yaw = yaw;
    this.player.pitch = pitch;
    this.player.gravityDown = gravityDown;
    this.player.roll = gravityDown ? 0 : Math.PI;
    this.player.targetRoll = this.player.roll;
    this.player.grounded = true;
    this.player.syncCamera();
    this.hud.setGravity(gravityDown);
  }

  setCinema(position, target) {
    this.cinema = {
      position: new THREE.Vector3(position.x, position.y, position.z),
      target: new THREE.Vector3(target.x, target.y, target.z),
    };
  }

  addShowcaseBuild(x, y, z, gravityDown) {
    const gs = gravityDown ? 1 : -1;
    const layout = [
      [0, 0, 0, BLOCKS[7].id], [1, 0, 0, BLOCKS[7].id], [2, 0, 0, BLOCKS[8].id],
      [0, 1, 0, BLOCKS[8].id], [2, 1, 0, BLOCKS[7].id], [1, 1, 0, BLOCKS[5].id],
    ];
    for (const [ox, oy, oz, id] of layout) {
      this.world.set(x + ox, y + oy * gs, z + oz, id);
      this.scene.rebuildAt(x + ox, y + oy * gs, z + oz);
    }
  }

  collectEverything() {
    this.shards.collectAll();
    this.hud.setShards(this.shards.total, this.shards.total);
  }
}
