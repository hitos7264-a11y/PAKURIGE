// ============================================
// ONE COAST - City Buildings
// ============================================
import * as THREE from 'three';

export function buildCity(buildingCount = 18, geomDetail = 1.0) {
  const group = new THREE.Group();
  const colliders = [];

  // メインストリート沿いに低層商店 (Union Mechanics 風)
  const shopColors = [0xe8d8b8, 0xd0b890, 0xb8a888, 0xc8b8a0, 0xa89880];
  const shopRoofColors = [0x8a4a3a, 0x6a4030, 0x553a2a];

  // 海側に向かう街並み（z=-80 から奥へ）
  for (let i = 0; i < buildingCount; i++) {
    const x = -380 + i * (760 / Math.max(1, buildingCount - 1)) + (Math.random() - 0.5) * 6;
    const isHigh = Math.random() < 0.25;
    const w = isHigh ? 22 + Math.random() * 14 : 28 + Math.random() * 10;
    const d = 14 + Math.random() * 10;
    const h = isHigh ? 30 + Math.random() * 30 : 8 + Math.random() * 6;
    const z = -90 - d / 2 - Math.random() * 30;

    const building = makeBuilding(w, h, d, isHigh, shopColors, shopRoofColors);
    building.position.set(x, h / 2 + 4, z);
    group.add(building);
    colliders.push({
      type: 'box',
      min: { x: x - w/2, z: z - d/2 },
      max: { x: x + w/2, z: z + d/2 }
    });

    // 看板
    if (!isHigh && Math.random() < 0.6) {
      const sign = makeSign(w * 0.5);
      sign.position.set(x, h + 4 + 1.5, z + d/2 + 0.1);
      group.add(sign);
    }
  }

  // 街灯
  for (let i = 0; i < 30; i++) {
    const x = -400 + i * (800 / 30);
    const lamp = makeStreetLamp();
    lamp.position.set(x, 4, -64);
    group.add(lamp);
  }

  // 電柱・電線（海岸沿いに）
  for (let i = 0; i < 20; i++) {
    const x = -400 + i * 42 + Math.random() * 6;
    const pole = makeUtilityPole();
    pole.position.set(x, 4, -55);
    group.add(pole);
  }

  // 遠景の高層ビル
  for (let i = 0; i < 6; i++) {
    const x = -300 + i * 100 + Math.random() * 20;
    const z = -300 - Math.random() * 200;
    const w = 25 + Math.random() * 20;
    const d = 25 + Math.random() * 20;
    const h = 60 + Math.random() * 60;
    const tower = makeBuilding(w, h, d, true, [0xe8e8e8, 0xd0d8e0, 0xb8c0c8], shopRoofColors);
    tower.position.set(x, h / 2, z);
    group.add(tower);
    colliders.push({ type: 'box', min: { x: x - w/2, z: z - d/2 }, max: { x: x + w/2, z: z + d/2 } });
  }

  return { group, colliders };
}

function makeBuilding(w, h, d, isHigh, palette, roofPalette) {
  const g = new THREE.Group();
  const color = palette[Math.floor(Math.random() * palette.length)];
  const wallMat = new THREE.MeshStandardMaterial({
    color, roughness: 0.85, metalness: 0.05,
    map: makeBuildingTexture(w, h, isHigh)
  });
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // 屋根
  const roofMat = new THREE.MeshStandardMaterial({
    color: roofPalette[Math.floor(Math.random() * roofPalette.length)],
    roughness: 0.9
  });
  if (!isHigh) {
    // 三角屋根
    const roofGeom = new THREE.ConeGeometry(Math.max(w, d) * 0.75, 3, 4);
    const roof = new THREE.Mesh(roofGeom, roofMat);
    roof.position.y = h / 2 + 1.4;
    roof.rotation.y = Math.PI / 4;
    roof.castShadow = true;
    g.add(roof);
  } else {
    // 屋上構造
    const top = new THREE.Mesh(
      new THREE.BoxGeometry(w * 0.4, 2, d * 0.4),
      roofMat
    );
    top.position.y = h / 2 + 1;
    top.castShadow = true;
    g.add(top);
  }
  return g;
}

function makeBuildingTexture(w, h, isHigh) {
  const cw = 256, ch = isHigh ? 512 : 128;
  const canvas = document.createElement('canvas');
  canvas.width = cw; canvas.height = ch;
  const ctx = canvas.getContext('2d');
  // ベース色（半透明で乗せる）
  ctx.fillStyle = '#d0c0a0';
  ctx.fillRect(0, 0, cw, ch);
  // ノイズ
  const img = ctx.getImageData(0, 0, cw, ch);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = (Math.random() - 0.5) * 24;
    img.data[i]   = clamp(img.data[i]   + v);
    img.data[i+1] = clamp(img.data[i+1] + v);
    img.data[i+2] = clamp(img.data[i+2] + v);
  }
  ctx.putImageData(img, 0, 0);
  // 窓
  if (isHigh) {
    const cols = 6, rows = 12;
    const ww = cw / cols * 0.6, wh = ch / rows * 0.5;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const lit = Math.random() < 0.3;
        ctx.fillStyle = lit ? '#ffe89a' : '#3a4858';
        const x = c * (cw / cols) + (cw / cols - ww) / 2;
        const y = r * (ch / rows) + (ch / rows - wh) / 2;
        ctx.fillRect(x, y, ww, wh);
      }
    }
  } else {
    // 商店: 1階に大きな窓、上に小窓
    ctx.fillStyle = '#3a4858';
    for (let c = 0; c < 4; c++) {
      ctx.fillRect(c * (cw / 4) + 10, ch * 0.55, cw / 4 - 20, ch * 0.35);
    }
    ctx.fillStyle = '#5a6878';
    for (let c = 0; c < 6; c++) {
      ctx.fillRect(c * (cw / 6) + 12, ch * 0.15, cw / 6 - 24, ch * 0.25);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function makeSign(width) {
  const g = new THREE.Group();
  const board = new THREE.Mesh(
    new THREE.BoxGeometry(width, 1.6, 0.2),
    new THREE.MeshStandardMaterial({ color: 0x1a2a4a, emissive: 0x223344, emissiveIntensity: 0.3 })
  );
  g.add(board);

  // テキスト風 (Canvas)
  const canvas = document.createElement('canvas');
  canvas.width = 512; canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#1a2a4a'; ctx.fillRect(0, 0, 512, 128);
  ctx.font = 'bold 64px sans-serif';
  ctx.fillStyle = '#ffd966';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const labels = ['SUNSET DINER', 'BAY CAFE', 'COAST MART', 'OCEAN GRILL', 'UNION MECHANICS', 'BEACH SHOP'];
  ctx.fillText(labels[Math.floor(Math.random() * labels.length)], 256, 64);
  const tex = new THREE.CanvasTexture(canvas);
  const front = new THREE.Mesh(
    new THREE.PlaneGeometry(width, 1.6),
    new THREE.MeshBasicMaterial({ map: tex })
  );
  front.position.z = 0.11;
  g.add(front);

  return g;
}

function makeStreetLamp() {
  const g = new THREE.Group();
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x222222, roughness: 0.6, metalness: 0.6 });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.18, 8, 8), poleMat);
  pole.position.y = 4;
  pole.castShadow = true;
  g.add(pole);

  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.5, 6), poleMat);
  arm.rotation.z = Math.PI / 2;
  arm.position.set(0.7, 7.8, 0);
  g.add(arm);

  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.3, 8, 6),
    new THREE.MeshStandardMaterial({ color: 0xfff2c0, emissive: 0xffe89a, emissiveIntensity: 0.6 })
  );
  head.position.set(1.4, 7.8, 0);
  g.add(head);
  return g;
}

function makeUtilityPole() {
  const g = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x6a503a, roughness: 0.95 });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.25, 14, 8), woodMat);
  pole.position.y = 7;
  pole.castShadow = true;
  g.add(pole);

  for (let i = 0; i < 2; i++) {
    const cross = new THREE.Mesh(
      new THREE.BoxGeometry(3, 0.15, 0.15),
      woodMat
    );
    cross.position.y = 11 + i * 1.2;
    g.add(cross);
  }
  return g;
}

function clamp(v) { return Math.max(0, Math.min(255, v)); }
