// ============================================
// ONE COAST - Beach Terrain
// ============================================
import * as THREE from 'three';

// プロシージャルなビーチ地形（砂浜・コンクリート堤防・ビーチ手前の通り）
export function buildBeach(renderer, geomDetail = 1.0) {
  const group = new THREE.Group();

  // 砂テクスチャ (Canvas で生成)
  const sandTex = makeSandTexture();
  sandTex.wrapS = sandTex.wrapT = THREE.RepeatWrapping;
  sandTex.repeat.set(60, 60);
  sandTex.anisotropy = renderer.capabilities.getMaxAnisotropy();

  // メイン地形 (砂浜)
  const segs = Math.max(32, Math.floor(128 * geomDetail));
  const terrainGeom = new THREE.PlaneGeometry(2000, 2000, segs, segs);
  // 高さに微細なノイズ
  const pos = terrainGeom.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getY(i);
    let h = 0;
    // 海側 (z>0) に向かって下がる
    if (z > -10) h -= Math.max(0, (z + 10) * 0.04);
    // ノイズ
    h += (Math.sin(x * 0.05) * Math.cos(z * 0.05)) * 0.6;
    h += (Math.sin(x * 0.2 + z * 0.3)) * 0.15;
    // 街側 (z<-50) は段差で上昇
    if (z < -60) h += Math.min(3, (-z - 60) * 0.06);
    pos.setZ(i, h);
  }
  terrainGeom.computeVertexNormals();
  const sandMat = new THREE.MeshStandardMaterial({
    map: sandTex,
    color: 0xead7b0,
    roughness: 0.95,
    metalness: 0.0,
  });
  const terrain = new THREE.Mesh(terrainGeom, sandMat);
  terrain.rotation.x = -Math.PI / 2;
  terrain.receiveShadow = true;
  group.add(terrain);

  // 堤防 (コンクリート)
  const wallMat = new THREE.MeshStandardMaterial({
    color: 0xb8b0a0,
    roughness: 0.85,
    metalness: 0.0,
    map: makeConcreteTexture(),
  });
  wallMat.map.wrapS = wallMat.map.wrapT = THREE.RepeatWrapping;
  wallMat.map.repeat.set(20, 1);

  const wall = new THREE.Mesh(
    new THREE.BoxGeometry(800, 4, 6),
    wallMat
  );
  wall.position.set(0, 2, -60);
  wall.receiveShadow = true;
  wall.castShadow = true;
  group.add(wall);

  // 街側の道路
  const roadMat = new THREE.MeshStandardMaterial({
    color: 0x2a2a2e, roughness: 0.9, metalness: 0.0,
    map: makeRoadTexture(),
  });
  roadMat.map.wrapS = roadMat.map.wrapT = THREE.RepeatWrapping;
  roadMat.map.repeat.set(40, 1);
  const road = new THREE.Mesh(
    new THREE.PlaneGeometry(800, 12),
    roadMat
  );
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, 4.01, -70);
  road.receiveShadow = true;
  group.add(road);

  // 歩道 (堤防の上)
  const walkMat = new THREE.MeshStandardMaterial({
    color: 0xc8c8c0, roughness: 0.95
  });
  const walk = new THREE.Mesh(
    new THREE.PlaneGeometry(800, 6),
    walkMat
  );
  walk.rotation.x = -Math.PI / 2;
  walk.position.set(0, 4.02, -60);
  walk.receiveShadow = true;
  group.add(walk);

  // 階段 (堤防→砂浜)
  for (let i = 0; i < 4; i++) {
    const stepMat = new THREE.MeshStandardMaterial({ color: 0xb0a890, roughness: 0.95 });
    const step = new THREE.Mesh(
      new THREE.BoxGeometry(8, 0.5, 1),
      stepMat
    );
    step.position.set(20, 3.5 - i * 0.9, -55 + i * 0.7);
    step.castShadow = true;
    step.receiveShadow = true;
    group.add(step);
  }

  return group;
}

// プロシージャル砂テクスチャ
function makeSandTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  // ベース
  ctx.fillStyle = '#e8d5a8';
  ctx.fillRect(0, 0, size, size);
  // 粒子
  const img = ctx.getImageData(0, 0, size, size);
  for (let i = 0; i < img.data.length; i += 4) {
    const r = Math.random();
    const v = (r - 0.5) * 28;
    img.data[i]   = clamp(img.data[i]   + v);
    img.data[i+1] = clamp(img.data[i+1] + v * 0.9);
    img.data[i+2] = clamp(img.data[i+2] + v * 0.5);
  }
  ctx.putImageData(img, 0, 0);
  // 微細な暗い斑点
  ctx.fillStyle = 'rgba(120,90,50,0.18)';
  for (let i = 0; i < 400; i++) {
    ctx.fillRect(Math.random()*size, Math.random()*size, 1, 1);
  }
  return new THREE.CanvasTexture(canvas);
}

function makeConcreteTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#aca296';
  ctx.fillRect(0, 0, size, size);
  const img = ctx.getImageData(0, 0, size, size);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = (Math.random() - 0.5) * 30;
    img.data[i]   = clamp(img.data[i]   + v);
    img.data[i+1] = clamp(img.data[i+1] + v);
    img.data[i+2] = clamp(img.data[i+2] + v);
  }
  ctx.putImageData(img, 0, 0);
  // パネルの目地
  ctx.strokeStyle = 'rgba(60,55,50,0.5)';
  ctx.lineWidth = 1;
  for (let x = 0; x < size; x += 64) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, size); ctx.stroke();
  }
  return new THREE.CanvasTexture(canvas);
}

function makeRoadTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#2c2c30';
  ctx.fillRect(0, 0, size, size);
  // ノイズ
  const img = ctx.getImageData(0, 0, size, size);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = (Math.random() - 0.5) * 18;
    img.data[i]   = clamp(img.data[i]   + v);
    img.data[i+1] = clamp(img.data[i+1] + v);
    img.data[i+2] = clamp(img.data[i+2] + v);
  }
  ctx.putImageData(img, 0, 0);
  // センターライン
  ctx.fillStyle = '#e8e8a0';
  ctx.fillRect(0, size/2 - 2, size, 4);
  return new THREE.CanvasTexture(canvas);
}

function clamp(v) { return Math.max(0, Math.min(255, v)); }
