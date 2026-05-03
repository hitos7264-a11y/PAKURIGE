// ============================================
// ONE COAST - Wooden Pier
// ============================================
import * as THREE from 'three';

export function buildPier() {
  const g = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({
    color: 0xa07850, roughness: 0.92, map: makePlankTexture()
  });
  woodMat.map.wrapS = woodMat.map.wrapT = THREE.RepeatWrapping;
  woodMat.map.repeat.set(8, 1);

  // 桟橋本体 (海に伸びる)
  const deck = new THREE.Mesh(
    new THREE.BoxGeometry(8, 0.4, 60),
    woodMat
  );
  deck.position.set(80, 1.5, 30);
  deck.castShadow = true;
  deck.receiveShadow = true;
  g.add(deck);

  // 杭
  const postMat = new THREE.MeshStandardMaterial({ color: 0x6a4830, roughness: 0.95 });
  for (let i = 0; i < 6; i++) {
    for (let s = -1; s <= 1; s += 2) {
      const post = new THREE.Mesh(
        new THREE.CylinderGeometry(0.25, 0.25, 4, 8),
        postMat
      );
      post.position.set(80 + s * 3.5, -0.5, 5 + i * 10);
      post.castShadow = true;
      g.add(post);
    }
  }

  // 手すり
  for (let s = -1; s <= 1; s += 2) {
    const rail = new THREE.Mesh(
      new THREE.BoxGeometry(0.15, 1.2, 60),
      postMat
    );
    rail.position.set(80 + s * 4, 2.4, 30);
    g.add(rail);
  }

  return g;
}

function makePlankTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256; canvas.height = 64;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#a07850';
  ctx.fillRect(0, 0, 256, 64);
  // 板の境界線
  ctx.strokeStyle = 'rgba(50,30,15,0.8)';
  ctx.lineWidth = 2;
  for (let x = 0; x <= 256; x += 32) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 64); ctx.stroke();
  }
  // 木目
  ctx.strokeStyle = 'rgba(80,50,25,0.4)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 40; i++) {
    const y = Math.random() * 64;
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 0; x < 256; x += 8) ctx.lineTo(x, y + (Math.random() - 0.5) * 2);
    ctx.stroke();
  }
  return new THREE.CanvasTexture(canvas);
}
