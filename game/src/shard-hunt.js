// Six sky shards: three on the ground island, three hanging under the sky
// island. They spin, bob and glow, and the nearest uncollected one is what the
// HUD compass points at.

import * as THREE from '../vendor/three.module.min.js';
import { COLORS } from './constants.js';

const PICKUP_HORIZONTAL = 1.7;
const PICKUP_VERTICAL = 2.4;

function glowCanvas() {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
  gradient.addColorStop(0, 'rgba(190,255,244,0.95)');
  gradient.addColorStop(0.35, 'rgba(95,242,214,0.5)');
  gradient.addColorStop(1, 'rgba(95,242,214,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  return canvas;
}

export class ShardHunt {
  constructor(scene, sites) {
    this.group = new THREE.Group();
    scene.add(this.group);
    this.entries = [];

    const glowTexture = new THREE.CanvasTexture(glowCanvas());
    const coreGeometry = new THREE.OctahedronGeometry(0.34, 0);
    const shellGeometry = new THREE.OctahedronGeometry(0.5, 0);
    const coreMaterial = new THREE.MeshBasicMaterial({ color: 0xd9fff8 });
    const shellMaterial = new THREE.MeshBasicMaterial({ color: COLORS.shard, transparent: true, opacity: 0.72 });

    for (const [index, site] of sites.entries()) {
      const holder = new THREE.Group();
      const core = new THREE.Mesh(coreGeometry, coreMaterial);
      const shell = new THREE.Mesh(shellGeometry, shellMaterial);
      shell.rotation.set(0.4, 0.3, 0.2);
      const glow = new THREE.Sprite(new THREE.SpriteMaterial({
        map: glowTexture,
        color: 0xffffff,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      glow.scale.set(2.4, 2.4, 1);
      holder.add(core, shell, glow);
      holder.position.set(site.x, site.y, site.z);
      this.group.add(holder);
      this.entries.push({ site, holder, shell, core, glow, collected: false, phase: index * 1.3 });
    }
    this.elapsed = 0;
  }

  reset() {
    for (const entry of this.entries) {
      entry.collected = false;
      entry.holder.visible = true;
      entry.holder.position.set(entry.site.x, entry.site.y, entry.site.z);
    }
    this.elapsed = 0;
  }

  get total() {
    return this.entries.length;
  }

  get collected() {
    return this.entries.filter((entry) => entry.collected).length;
  }

  get remaining() {
    return this.entries.filter((entry) => !entry.collected);
  }

  update(dt, camera, gs) {
    this.elapsed += dt;
    const t = this.elapsed;
    for (const entry of this.entries) {
      if (entry.collected) continue;
      entry.holder.rotation.y += dt * 1.5;
      entry.shell.rotation.z += dt * 0.8;
      entry.holder.position.y = entry.site.y + Math.sin(t * 1.8 + entry.phase) * 0.16 * gs;
      const pulse = 2.1 + Math.sin(t * 3 + entry.phase) * 0.35;
      entry.glow.scale.set(pulse, pulse, 1);
    }
    void camera;
  }

  // Returns the index of a shard picked up this frame, or -1.
  collect(position) {
    for (const [index, entry] of this.entries.entries()) {
      if (entry.collected) continue;
      const dx = position.x - entry.site.x;
      const dz = position.z - entry.site.z;
      const dy = position.y - entry.site.y;
      if (Math.hypot(dx, dz) <= PICKUP_HORIZONTAL && Math.abs(dy) <= PICKUP_VERTICAL) {
        entry.collected = true;
        entry.holder.visible = false;
        return index;
      }
    }
    return -1;
  }

  collectAll() {
    for (const entry of this.entries) {
      entry.collected = true;
      entry.holder.visible = false;
    }
  }

  nearest(position) {
    let best = null;
    let bestDistance = Infinity;
    for (const entry of this.entries) {
      if (entry.collected) continue;
      const distance = Math.hypot(position.x - entry.site.x, position.y - entry.site.y, position.z - entry.site.z);
      if (distance < bestDistance) {
        bestDistance = distance;
        best = entry;
      }
    }
    return best ? { entry: best, distance: bestDistance } : null;
  }

  dispose() {
    this.group.parent?.remove(this.group);
  }
}
