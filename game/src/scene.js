// The three.js side of Flip Isles: renderer, camera, sky, lights and the chunk
// meshes. Game logic never touches three.js directly; it asks this class to
// rebuild the chunks a block edit touched.

import * as THREE from '../vendor/three.module.min.js';
import { buildBlockAtlas } from './block-textures.js';
import { buildChunkGeometry } from './chunk-mesher.js';
import { CHUNK, COLORS } from './constants.js';

function skyCanvas() {
  const canvas = document.createElement('canvas');
  canvas.width = 4;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createLinearGradient(0, 0, 0, 256);
  gradient.addColorStop(0, '#0d1730');
  gradient.addColorStop(0.34, '#243a63');
  gradient.addColorStop(0.56, '#4f6a9e');
  gradient.addColorStop(0.72, '#8ea4cf');
  gradient.addColorStop(0.86, '#c8a98f');
  gradient.addColorStop(1, '#2a2a44');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 4, 256);
  return canvas;
}

export class VoxelScene {
  constructor(canvas) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(COLORS.fog, 0.0048);

    this.camera = new THREE.PerspectiveCamera(72, 1, 0.08, 640);
    this.camera.position.set(40, 40, 40);

    const skyTexture = new THREE.CanvasTexture(skyCanvas());
    skyTexture.colorSpace = THREE.SRGBColorSpace;
    this.sky = new THREE.Mesh(
      new THREE.SphereGeometry(420, 24, 16),
      new THREE.MeshBasicMaterial({ map: skyTexture, side: THREE.BackSide, depthWrite: false, fog: false }),
    );
    this.sky.renderOrder = -2;
    this.scene.add(this.sky);

    this.hemi = new THREE.HemisphereLight(0xc6d8ff, 0x5a4438, 1.0);
    this.scene.add(this.hemi);

    // A soft floor bounce: the sky island is walked on its underside, so the
    // faces pointing down must stay readable, not black.
    this.glowFill = new THREE.AmbientLight(0x8fa6cf, 0.62);
    this.scene.add(this.glowFill);

    this.sun = new THREE.DirectionalLight(0xffe3b8, 1.7);
    this.sun.position.set(58, 96, 26);
    this.scene.add(this.sun);

    this.underglow = new THREE.DirectionalLight(0x9fc4ff, 0.65);
    this.underglow.position.set(-30, -40, 20);
    this.scene.add(this.underglow);

    this.atlas = new THREE.CanvasTexture(buildBlockAtlas());
    this.atlas.colorSpace = THREE.SRGBColorSpace;
    this.atlas.magFilter = THREE.NearestFilter;
    this.atlas.minFilter = THREE.LinearMipmapLinearFilter;
    this.atlas.generateMipmaps = true;

    this.material = new THREE.MeshLambertMaterial({ map: this.atlas, vertexColors: true });

    this.chunkMeshes = new Map();
    this.world = null;

    this.selection = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(1.004, 1.004, 1.004)),
      new THREE.LineBasicMaterial({ color: 0xf4fff8, transparent: true, opacity: 0.7, depthTest: false }),
    );
    this.selection.visible = false;
    this.selection.renderOrder = 5;
    this.scene.add(this.selection);

    this.clouds = new THREE.Group();
    const cloudMaterial = new THREE.MeshLambertMaterial({ color: 0xdfe8ff, transparent: true, opacity: 0.72 });
    for (const [cx, cy, cz, scale] of [
      [-62, 52, -34, 7], [58, 46, -48, 9], [-38, 40, 58, 6], [66, 58, 40, 8], [4, 62, -62, 10],
    ]) {
      const cloud = new THREE.Group();
      const count = 3 + (Math.abs(cx) % 3);
      for (let i = 0; i < count; i += 1) {
        const box = new THREE.Mesh(new THREE.BoxGeometry(scale * (0.7 + (i % 2) * 0.5), 1.6, scale * 0.8), cloudMaterial);
        box.position.set((i - count / 2) * scale * 0.8, (i % 2) * 1.2, (i % 3) * scale * 0.3);
        cloud.add(box);
      }
      cloud.position.set(cx, cy, cz);
      this.clouds.add(cloud);
    }
    this.scene.add(this.clouds);

    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  resize() {
    const width = window.innerWidth;
    const height = window.innerHeight;
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / Math.max(1, height);
    this.camera.updateProjectionMatrix();
  }

  attachWorld(world) {
    this.world = world;
  }

  rebuildChunk(cx, cy, cz) {
    const key = `${cx},${cy},${cz}`;
    const existing = this.chunkMeshes.get(key);
    if (existing) {
      this.scene.remove(existing);
      existing.geometry.dispose();
      this.chunkMeshes.delete(key);
    }
    const geometry = buildChunkGeometry(this.world, cx, cy, cz);
    if (!geometry) return;
    const mesh = new THREE.Mesh(geometry, this.material);
    mesh.matrixAutoUpdate = false;
    this.chunkMeshes.set(key, mesh);
    this.scene.add(mesh);
  }

  rebuildAll() {
    for (const mesh of this.chunkMeshes.values()) {
      this.scene.remove(mesh);
      mesh.geometry.dispose();
    }
    this.chunkMeshes.clear();
    const chunksX = Math.ceil(this.world.width / CHUNK);
    const chunksY = Math.ceil(this.world.height / CHUNK);
    const chunksZ = Math.ceil(this.world.depth / CHUNK);
    for (let cy = 0; cy < chunksY; cy += 1) {
      for (let cz = 0; cz < chunksZ; cz += 1) {
        for (let cx = 0; cx < chunksX; cx += 1) {
          this.rebuildChunk(cx, cy, cz);
        }
      }
    }
  }

  // Rebuild the chunk holding a block, plus any neighbour chunk it touches.
  rebuildAt(x, y, z) {
    const touched = new Set();
    const lx = x % CHUNK;
    const ly = y % CHUNK;
    const lz = z % CHUNK;
    touched.add(`${Math.floor(x / CHUNK)},${Math.floor(y / CHUNK)},${Math.floor(z / CHUNK)}`);
    if (lx === 0) touched.add(`${Math.floor(x / CHUNK) - 1},${Math.floor(y / CHUNK)},${Math.floor(z / CHUNK)}`);
    if (lx === CHUNK - 1) touched.add(`${Math.floor(x / CHUNK) + 1},${Math.floor(y / CHUNK)},${Math.floor(z / CHUNK)}`);
    if (ly === 0) touched.add(`${Math.floor(x / CHUNK)},${Math.floor(y / CHUNK) - 1},${Math.floor(z / CHUNK)}`);
    if (ly === CHUNK - 1) touched.add(`${Math.floor(x / CHUNK)},${Math.floor(y / CHUNK) + 1},${Math.floor(z / CHUNK)}`);
    if (lz === 0) touched.add(`${Math.floor(x / CHUNK)},${Math.floor(y / CHUNK)},${Math.floor(z / CHUNK) - 1}`);
    if (lz === CHUNK - 1) touched.add(`${Math.floor(x / CHUNK)},${Math.floor(y / CHUNK)},${Math.floor(z / CHUNK) + 1}`);
    for (const key of touched) {
      const [cx, cy, cz] = key.split(',').map(Number);
      this.rebuildChunk(cx, cy, cz);
    }
  }

  highlightBlock(block) {
    if (!block) {
      this.selection.visible = false;
      return;
    }
    this.selection.visible = true;
    this.selection.position.set(block.x + 0.5, block.y + 0.5, block.z + 0.5);
  }

  render(dt) {
    this.clouds.position.x = Math.sin((performance.now() / 1000) * 0.01) * 3;
    this.renderer.render(this.scene, this.camera);
    void dt;
  }
}
