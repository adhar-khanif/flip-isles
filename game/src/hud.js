// Everything the player reads: shard count, hearts, gravity direction, timer,
// hotbar, crosshair compass and the title/win/game-over screens.

import { BLOCKS, HOTBAR } from './blocks.js';
import { tilePreview } from './block-textures.js';
import { START } from './constants.js';

function formatTime(seconds) {
  const whole = Math.max(0, Math.floor(seconds));
  const minutes = Math.floor(whole / 60);
  const rest = whole % 60;
  return `${minutes}:${String(rest).padStart(2, '0')}`;
}

export class Hud {
  constructor() {
    this.hud = document.getElementById('hud');
    this.shardCount = document.getElementById('shard-count');
    this.hearts = document.getElementById('hearts');
    this.gravity = document.getElementById('gravity-value');
    this.timer = document.getElementById('timer');
    this.hotbar = document.getElementById('hotbar');
    this.blockLabel = document.getElementById('block-label');
    this.compass = document.getElementById('compass');
    this.compassArrow = document.getElementById('compass-arrow');
    this.compassDistance = document.getElementById('compass-distance');
    this.damageFlash = document.getElementById('damage-flash');

    this.titleScreen = document.getElementById('title-screen');
    this.winScreen = document.getElementById('win-screen');
    this.gameoverScreen = document.getElementById('gameover-screen');
    this.winCopy = document.getElementById('win-copy');
    this.gameoverCopy = document.getElementById('gameover-copy');
    this.pauseHint = document.getElementById('pause-hint');
    this.loading = document.getElementById('loading');

    this.onStart = null;
    this.onRestart = null;
    this.onSlot = null;

    this.buildHearts();
    this.buildHotbar();

    document.getElementById('start-button').addEventListener('click', () => this.onStart?.());
    document.getElementById('win-restart').addEventListener('click', () => this.onRestart?.());
    document.getElementById('lose-restart').addEventListener('click', () => this.onRestart?.());

    this.slots = [...this.hotbar.querySelectorAll('.slot')];
  }

  buildHearts() {
    this.hearts.replaceChildren();
    for (let i = 0; i < START.hearts; i += 1) {
      const heart = document.createElement('span');
      heart.className = 'heart';
      heart.textContent = '♥';
      this.hearts.append(heart);
    }
    this.heartNodes = [...this.hearts.children];
  }

  buildHotbar() {
    this.hotbar.replaceChildren();
    HOTBAR.forEach((blockId, index) => {
      const block = BLOCKS[blockId];
      const slot = document.createElement('button');
      slot.type = 'button';
      slot.className = 'slot';
      slot.title = `${index + 1} · ${block.name}`;
      slot.style.borderColor = block.swatch;

      const preview = document.createElement('img');
      preview.src = tilePreview(block.faces.top);
      preview.alt = block.name;
      preview.draggable = false;

      const key = document.createElement('span');
      key.className = 'key';
      key.textContent = String(index + 1);

      slot.append(preview, key);
      slot.addEventListener('mousedown', (event) => {
        event.preventDefault();
        this.onSlot?.(index);
      });
      this.hotbar.append(slot);
    });
  }

  setShards(collected, total) {
    this.shardCount.textContent = `${collected} / ${total}`;
  }

  setHearts(hearts) {
    this.heartNodes.forEach((node, index) => {
      node.classList.toggle('spent', index >= hearts);
    });
  }

  setGravity(down) {
    this.gravity.textContent = down ? 'DOWN' : 'UP';
    this.gravity.classList.toggle('gravity-down', down);
    this.gravity.classList.toggle('gravity-up', !down);
  }

  setTimer(seconds) {
    this.timer.textContent = formatTime(seconds);
  }

  setSelected(index) {
    this.slots.forEach((slot, i) => slot.classList.toggle('selected', i === index));
    const block = BLOCKS[HOTBAR[index]];
    this.blockLabel.textContent = block.name;
  }

  setCompass(angle, distance) {
    if (angle === null) {
      this.compass.classList.add('hidden');
      return;
    }
    this.compass.classList.remove('hidden');
    this.compassArrow.style.transform = `rotate(${angle}rad)`;
    this.compassDistance.textContent = `${Math.round(distance)} m`;
  }

  flashDamage() {
    this.damageFlash.classList.add('show');
    window.setTimeout(() => this.damageFlash.classList.remove('show'), 80);
  }

  showTitle() {
    this.hud.classList.add('hidden');
    this.titleScreen.classList.remove('hidden');
    this.winScreen.classList.add('hidden');
    this.gameoverScreen.classList.add('hidden');
    this.pauseHint.classList.add('hidden');
  }

  showPlaying() {
    this.hud.classList.remove('hidden');
    this.titleScreen.classList.add('hidden');
    this.winScreen.classList.add('hidden');
    this.gameoverScreen.classList.add('hidden');
  }

  showWin(seconds, collected, total) {
    this.hud.classList.add('hidden');
    this.winScreen.classList.remove('hidden');
    this.pauseHint.classList.add('hidden');
    this.winCopy.textContent = `Every shard found in ${formatTime(seconds)} — the isles hold their breath.`;
    this.setShards(collected, total);
  }

  showGameOver(collected, total) {
    this.hud.classList.add('hidden');
    this.gameoverScreen.classList.remove('hidden');
    this.pauseHint.classList.add('hidden');
    this.gameoverCopy.textContent = `${collected} of ${total} shards found before the void won.`;
  }

  showPause(show) {
    this.pauseHint.classList.toggle('hidden', !show);
  }

  hideLoading() {
    this.loading.classList.add('hidden');
  }
}
