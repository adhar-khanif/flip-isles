// A small pool of coloured points thrown out when a block breaks. Points keep
// it to one draw call no matter how much is being mined.

import * as THREE from '../vendor/three.module.min.js';

const MAX_PARTICLES = 260;

export class BreakParticles {
  constructor(scene) {
    this.max = MAX_PARTICLES;
    this.positions = new Float32Array(MAX_PARTICLES * 3).fill(-9999);
    this.colors = new Float32Array(MAX_PARTICLES * 3);
    this.velocities = new Float32Array(MAX_PARTICLES * 3);
    this.life = new Float32Array(MAX_PARTICLES);
    this.cursor = 0;

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(this.positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(this.colors, 3));
    geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(40, 50, 40), 200);

    this.material = new THREE.PointsMaterial({
      size: 0.17,
      vertexColors: true,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
      sizeAttenuation: true,
    });
    this.points = new THREE.Points(geometry, this.material);
    this.points.frustumCulled = false;
    scene.add(this.points);
    this.color = new THREE.Color();
  }

  spawn(x, y, z, hexColor, gs, count = 14) {
    this.color.set(hexColor);
    for (let i = 0; i < count; i += 1) {
      const slot = this.cursor;
      this.cursor = (this.cursor + 1) % this.max;
      const j = slot * 3;
      this.positions[j] = x + (Math.random() - 0.5) * 0.7;
      this.positions[j + 1] = y + (Math.random() - 0.5) * 0.7;
      this.positions[j + 2] = z + (Math.random() - 0.5) * 0.7;
      const speed = 1.4 + Math.random() * 2.6;
      this.velocities[j] = (Math.random() - 0.5) * speed;
      this.velocities[j + 1] = (Math.random() - 0.5) * speed - gs * 1.2;
      this.velocities[j + 2] = (Math.random() - 0.5) * speed;
      const shade = 0.75 + Math.random() * 0.35;
      this.colors[j] = this.color.r * shade;
      this.colors[j + 1] = this.color.g * shade;
      this.colors[j + 2] = this.color.b * shade;
      this.life[slot] = 0.6 + Math.random() * 0.35;
    }
    this.points.geometry.attributes.position.needsUpdate = true;
    this.points.geometry.attributes.color.needsUpdate = true;
  }

  update(dt, gs) {
    let dirty = false;
    for (let slot = 0; slot < this.max; slot += 1) {
      if (this.life[slot] <= 0) continue;
      this.life[slot] -= dt;
      const j = slot * 3;
      if (this.life[slot] <= 0) {
        this.positions[j] = -9999;
        this.positions[j + 1] = -9999;
        this.positions[j + 2] = -9999;
        dirty = true;
        continue;
      }
      this.velocities[j + 1] -= gs * 14 * dt;
      this.positions[j] += this.velocities[j] * dt;
      this.positions[j + 1] += this.velocities[j + 1] * dt;
      this.positions[j + 2] += this.velocities[j + 2] * dt;
      dirty = true;
    }
    if (dirty) this.points.geometry.attributes.position.needsUpdate = true;
  }

  clear() {
    this.life.fill(0);
    this.positions.fill(-9999);
    this.points.geometry.attributes.position.needsUpdate = true;
  }
}
