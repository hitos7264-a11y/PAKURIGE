// ============================================
// ONE COAST - NPC Manager
// ============================================
import * as THREE from 'three';
import { makeCharacter } from './player.js';
import { AIInference } from './npu.js';

const NPC_NAMES = [
  'Katsudon Desuuuuuuu', 'Aiko Tanaka', 'Marcus King', 'Lin Wei', 'Sven Holm',
  'Nadia Park', 'Diego Cruz', 'Hana Suzuki', 'Ryo Kobayashi', 'Sara Lopez',
  'Yuki Sato', 'Ben Carter', 'Mia Chen', 'Jonas Weber', 'Oliver Park',
  'Zoe Bennett', 'Hiro Yamada', 'Layla Ahmed', 'Theo Brun', 'Karina V.',
];

const DIALOGS = [
  '今日はいい天気だね。海に行くんだ？',
  'この街は夕暮れがすごく綺麗なんだよ。',
  '桟橋の方に新しい店ができたらしいよ。',
  '波の音、ずっと聞いてられる…',
  '気をつけて。最近、観光客が多くてさ。',
  'ねえ、撮ってもらってもいい？',
  'コーストフェスタがもうすぐだよ！',
  'こんにちは、いい一日を！',
];

export class NPCManager {
  constructor(engine, world, player) {
    this.engine = engine;
    this.world = world;
    this.player = player;
    this.npcs = [];
    this.ai = new AIInference(window.Game.npuInfo || { available: false });
  }

  spawnAll() {
    const count = this.world.settings.preset.npcCount;
    const colors = [
      [0xffffff, 0x202030], [0xc04040, 0x202030], [0x4060a0, 0x303040],
      [0xe8c060, 0x402020], [0x60c080, 0x202030], [0xa060c0, 0x303040],
      [0xffe0c0, 0x404050], [0xb05050, 0x202030],
    ];
    for (let i = 0; i < count; i++) {
      const [shirt, pants] = colors[i % colors.length];
      const mesh = makeCharacter('npc' + i, shirt, pants);
      // 配置
      const onPier = Math.random() < 0.3;
      let x, z;
      if (onPier) {
        x = 78 + (Math.random() - 0.5) * 6;
        z = 5 + Math.random() * 50;
        mesh.position.set(x, 1.7, z);
      } else if (Math.random() < 0.5) {
        // 街の歩道
        x = -380 + Math.random() * 760;
        z = -60;
        mesh.position.set(x, 4.2, z);
      } else {
        // ビーチ
        x = (Math.random() - 0.5) * 360;
        z = -10 + (Math.random() - 0.5) * 40;
        mesh.position.set(x, 0, z);
      }
      this.engine.scene.add(mesh);

      // ネームタグ (Sprite)
      const nameTag = makeNameTag(NPC_NAMES[i % NPC_NAMES.length], i + 5);
      nameTag.position.y = 2.6;
      mesh.add(nameTag);

      this.npcs.push({
        mesh, name: NPC_NAMES[i % NPC_NAMES.length],
        position: mesh.position,
        velocity: new THREE.Vector3(),
        target: new THREE.Vector3(),
        state: 'idle',
        timer: Math.random() * 3,
        walkPhase: 0,
        dialog: DIALOGS[i % DIALOGS.length],
      });
    }

    // インタラクト
    window.addEventListener('player-interact', () => this._tryInteract());
  }

  _tryInteract() {
    const px = this.player.position.x, pz = this.player.position.z;
    let best = null, bestD = 4;
    for (const n of this.npcs) {
      const d = Math.hypot(n.position.x - px, n.position.z - pz);
      if (d < bestD) { bestD = d; best = n; }
    }
    if (best) {
      const box = document.getElementById('dialog-box');
      document.getElementById('dialog-name').textContent = best.name;
      document.getElementById('dialog-text').textContent = best.dialog;
      box.classList.remove('hidden');
      box.onclick = () => box.classList.add('hidden');
      // 自動で閉じる
      clearTimeout(this._dialogTO);
      this._dialogTO = setTimeout(() => box.classList.add('hidden'), 6000);
    }
  }

  update(dt) {
    // インタラクトプロンプト
    let near = null, nearD = 3;
    for (const n of this.npcs) {
      const d = Math.hypot(n.position.x - this.player.position.x, n.position.z - this.player.position.z);
      if (d < nearD) { nearD = d; near = n; }
    }
    const prompt = document.getElementById('interact-prompt');
    if (near) {
      prompt.classList.remove('hidden');
      document.getElementById('interact-text').textContent = `${near.name}と話す`;
    } else {
      prompt.classList.add('hidden');
    }

    for (const n of this.npcs) {
      n.timer -= dt;
      if (n.timer <= 0) {
        // AI判断
        const decision = this.ai.decide(n, this.player, dt);
        if (decision.action === 'wander') {
          n.state = 'walk';
          n.target.set(
            n.position.x + (Math.random() - 0.5) * 14,
            n.position.y,
            n.position.z + (Math.random() - 0.5) * 14
          );
          n.timer = 3 + Math.random() * 4;
        } else if (decision.action === 'look') {
          n.state = 'idle';
          // プレイヤーを向く
          const dx = decision.target.x - n.position.x;
          const dz = decision.target.z - n.position.z;
          n.mesh.rotation.y = Math.atan2(dx, dz);
          n.timer = 1.5 + Math.random();
        } else {
          n.state = 'idle';
          n.timer = 2 + Math.random() * 2;
        }
      }

      if (n.state === 'walk') {
        const dx = n.target.x - n.position.x;
        const dz = n.target.z - n.position.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 0.3) {
          const sp = 1.6;
          n.velocity.x = (dx / dist) * sp;
          n.velocity.z = (dz / dist) * sp;
          n.position.x += n.velocity.x * dt;
          n.position.z += n.velocity.z * dt;
          n.mesh.rotation.y = Math.atan2(dx, dz);
          // 歩行アニメ
          n.walkPhase += dt * 7;
          const swing = Math.sin(n.walkPhase) * 0.4;
          if (n.mesh.userData.legL) n.mesh.userData.legL.rotation.x = swing;
          if (n.mesh.userData.legR) n.mesh.userData.legR.rotation.x = -swing;
        } else {
          n.state = 'idle';
        }
      }
    }
  }
}

function makeNameTag(name, level) {
  const canvas = document.createElement('canvas');
  canvas.width = 512; canvas.height = 96;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 512, 96);
  // 王冠アイコン的な（roundRect 非対応ブラウザ向けにフォールバック）
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(50, 16, 412, 64, 32);
  } else {
    const x = 50, y = 16, w = 412, h = 64, r = 32;
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
  }
  ctx.closePath();
  ctx.fill();
  // レベル円
  ctx.fillStyle = '#ffce4d';
  ctx.beginPath(); ctx.arc(82, 48, 22, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#000';
  ctx.font = 'bold 22px sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(level, 82, 48);
  // 名前
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 28px sans-serif';
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText(name, 116, 48);
  const tex = new THREE.CanvasTexture(canvas);
  tex.minFilter = THREE.LinearFilter;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(2.6, 0.5, 1);
  return sprite;
}
