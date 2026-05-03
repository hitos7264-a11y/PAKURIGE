// ============================================
// ONE COAST - Props (Palm, Bush, Rock, etc.)
// ============================================
import * as THREE from 'three';

// 椰子の木 (インスタンス用に幹と葉のジオメトリを返す)
export function buildPalmTree() {
  // 幹 (湾曲したシリンダー)
  const trunkGeom = new THREE.CylinderGeometry(0.25, 0.4, 8, 8, 6);
  const pos = trunkGeom.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    const t = (y + 4) / 8;
    pos.setX(i, pos.getX(i) + Math.sin(t * 1.5) * 0.4);
  }
  trunkGeom.computeVertexNormals();
  trunkGeom.translate(0, 4, 0);

  const trunkMat = new THREE.MeshStandardMaterial({
    color: 0x6a5030,
    roughness: 0.95,
    map: makeBarkTexture(),
  });

  // 葉 (細長い三角の組み合わせ)
  const leafShape = new THREE.Shape();
  leafShape.moveTo(0, 0);
  leafShape.bezierCurveTo(0.3, 0.4, 1.5, 0.6, 3, 0);
  leafShape.bezierCurveTo(1.5, -0.2, 0.3, -0.1, 0, 0);
  const leafGeom = new THREE.ShapeGeometry(leafShape, 6);
  // 中央のラインで折り曲げ
  const lpos = leafGeom.attributes.position;
  for (let i = 0; i < lpos.count; i++) {
    const x = lpos.getX(i);
    const z = Math.sin((x / 3) * Math.PI) * 0.3;
    lpos.setZ(i, z);
  }
  leafGeom.computeVertexNormals();

  const leafMat = new THREE.MeshStandardMaterial({
    color: 0x4a8a3a,
    roughness: 0.85,
    side: THREE.DoubleSide,
  });

  return { trunkGeom, trunkMat, leafGeom, leafMat };
}

function makeBarkTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 64; canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#5a4028';
  ctx.fillRect(0, 0, 64, 256);
  ctx.strokeStyle = 'rgba(40,28,18,0.6)';
  ctx.lineWidth = 1;
  for (let y = 0; y < 256; y += 8) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 0; x < 64; x += 4) {
      ctx.lineTo(x, y + Math.random() * 3);
    }
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

// 茂み（ローポリの球の組み合わせ）
export function buildBush() {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: new THREE.Color().setHSL(0.28 + Math.random() * 0.08, 0.55, 0.35),
    roughness: 0.9,
    flatShading: true,
  });
  const count = 3 + Math.floor(Math.random() * 3);
  for (let i = 0; i < count; i++) {
    const s = 0.4 + Math.random() * 0.5;
    const sphere = new THREE.Mesh(
      new THREE.IcosahedronGeometry(s, 0),
      mat
    );
    sphere.position.set(
      (Math.random() - 0.5) * 0.8,
      s * 0.7,
      (Math.random() - 0.5) * 0.8
    );
    g.add(sphere);
  }
  return g;
}

// 岩 (ノイズで凸凹したIcosahedron)
export function buildRock() {
  const geom = new THREE.IcosahedronGeometry(1.5, 1);
  const pos = geom.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const v = new THREE.Vector3().fromBufferAttribute(pos, i);
    v.multiplyScalar(0.85 + Math.random() * 0.4);
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geom.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({
    color: 0xc8c0b0, roughness: 0.95, flatShading: true
  });
  return new THREE.Mesh(geom, mat);
}
