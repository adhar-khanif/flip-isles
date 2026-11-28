// The player: a box body with first-person camera look, movement, jumping and
// the one rule Flip Isles bends — gravity can point either way, and the camera
// rolls over with it, so the sky island's underside becomes the floor.

import * as THREE from '../vendor/three.module.min.js';
import { PLAYER } from './constants.js';
import { moveBody } from './voxel-physics.js';

const LOOK_SENSITIVITY = 0.0022;
const PITCH_LIMIT = Math.PI / 2 - 0.02;

const _qYaw = new THREE.Quaternion();
const _qPitch = new THREE.Quaternion();
const _qRoll = new THREE.Quaternion();
const AXIS_Y = new THREE.Vector3(0, 1, 0);
const AXIS_X = new THREE.Vector3(1, 0, 0);
const AXIS_Z = new THREE.Vector3(0, 0, 1);

export class Player {
  constructor(world, camera) {
    this.world = world;
    this.camera = camera;
    this.position = new THREE.Vector3(40, 40, 40);
    this.velocity = new THREE.Vector3();
    this.yaw = 0;
    this.pitch = 0;
    this.gravityDown = true;
    this.roll = 0;
    this.targetRoll = 0;
    this.grounded = false;
    this.grace = 0;
    this.stepPhase = 0;
    this.flipCount = 0;
  }

  // gs == +1: the player's up is world +Y. gs == -1: it is world -Y.
  get gs() {
    return this.gravityDown ? 1 : -1;
  }

  get eyePosition() {
    return new THREE.Vector3(
      this.position.x,
      this.position.y + this.gs * PLAYER.eyeOffset,
      this.position.z,
    );
  }

  get forward() {
    const cp = Math.cos(this.pitch);
    return new THREE.Vector3(-cp * Math.sin(this.yaw), Math.sin(this.pitch), -cp * Math.cos(this.yaw));
  }

  get yawRight() {
    const side = this.roll > Math.PI / 2 ? -1 : 1;
    return new THREE.Vector3(Math.cos(this.yaw) * side, 0, -Math.sin(this.yaw) * side);
  }

  reset(spawn, gravityDown = true) {
    this.position.set(spawn.x, spawn.y, spawn.z);
    this.velocity.set(0, 0, 0);
    this.yaw = spawn.yaw ?? 0;
    this.pitch = 0;
    this.gravityDown = gravityDown;
    this.roll = gravityDown ? 0 : Math.PI;
    this.targetRoll = this.roll;
    this.grounded = false;
    this.grace = PLAYER.respawnGrace;
    this.stepPhase = 0;
    this.flipCount = 0;
  }

  flipGravity() {
    this.gravityDown = !this.gravityDown;
    this.targetRoll = this.gravityDown ? 0 : Math.PI;
    this.velocity.y *= 0.25;
    this.grounded = false;
    this.flipCount += 1;
  }

  applyLook(dx, dy) {
    this.yaw -= this.gs * dx * LOOK_SENSITIVITY;
    this.pitch -= this.gs * dy * LOOK_SENSITIVITY;
    this.pitch = Math.max(-PITCH_LIMIT, Math.min(PITCH_LIMIT, this.pitch));
  }

  // The block directly under the player's feet, whichever way "under" is.
  standingBlock() {
    const contactY = this.position.y - this.gs * (PLAYER.height / 2 + 0.12);
    return this.world.get(Math.floor(this.position.x), Math.floor(contactY), Math.floor(this.position.z));
  }

  update(dt, input) {
    const mouse = input.takeMouseDelta();
    this.applyLook(mouse.dx, mouse.dy);

    const gs = this.gs;
    const forward = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    const right = this.yawRight;

    let moveX = 0;
    let moveZ = 0;
    if (input.isDown('KeyW')) moveZ += 1;
    if (input.isDown('KeyS')) moveZ -= 1;
    if (input.isDown('KeyD')) moveX += 1;
    if (input.isDown('KeyA')) moveX -= 1;

    const wish = new THREE.Vector3()
      .addScaledVector(forward, moveZ)
      .addScaledVector(right, moveX);
    if (wish.lengthSq() > 1) wish.normalize();
    wish.multiplyScalar(PLAYER.walkSpeed);

    const control = 1 - Math.exp(-dt * (this.grounded ? 16 : 5));
    this.velocity.x += (wish.x - this.velocity.x) * control;
    this.velocity.z += (wish.z - this.velocity.z) * control;

    if (input.isDown('Space') && this.grounded) {
      this.velocity.y = gs * PLAYER.jumpSpeed;
      this.grounded = false;
    }

    this.velocity.y -= gs * PLAYER.gravity * dt;
    this.velocity.y = Math.max(-PLAYER.maxFallSpeed, Math.min(PLAYER.maxFallSpeed, this.velocity.y));

    const hit = moveBody(
      this.world,
      this.position,
      this.velocity,
      dt,
      PLAYER.halfWidth,
      PLAYER.height,
      gs,
      this.grounded,
    );
    this.grounded = gs > 0 ? hit.hitBelow : hit.hitAbove;

    if (this.grounded && Math.abs(this.velocity.x) + Math.abs(this.velocity.z) > 0.5) {
      this.stepPhase += dt * 9;
    }

    if (this.grace > 0) this.grace = Math.max(0, this.grace - dt);

    const rollGoal = this.targetRoll;
    this.roll += (rollGoal - this.roll) * (1 - Math.exp(-dt * 8.5));
    if (Math.abs(rollGoal - this.roll) < 0.002) this.roll = rollGoal;

    this.syncCamera();
  }

  syncCamera() {
    const bob = this.grounded ? Math.sin(this.stepPhase) * 0.035 : 0;
    this.camera.position.copy(this.position);
    this.camera.position.y += this.gs * (PLAYER.eyeOffset + bob);

    _qYaw.setFromAxisAngle(AXIS_Y, this.yaw);
    _qPitch.setFromAxisAngle(AXIS_X, this.pitch);
    _qRoll.setFromAxisAngle(AXIS_Z, this.roll);
    this.camera.quaternion.copy(_qYaw).multiply(_qPitch).multiply(_qRoll);
  }

  // Look direction without the roll, for the shard compass.
  compassBasis() {
    const forward = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    const side = this.roll > Math.PI / 2 ? -1 : 1;
    const right = new THREE.Vector3(Math.cos(this.yaw) * side, 0, -Math.sin(this.yaw) * side);
    return { forward, right };
  }
}
