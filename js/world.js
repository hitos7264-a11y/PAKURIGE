// ============================================
// ONE COAST - World Generation
// ============================================
import * as THREE from 'three';
import { Water } from 'three/addons/objects/Water.js';
import { buildBeach } from './world/beach.js';
import { buildCity } from './world/city.js';
import { buildPalmTree, buildBush, buildRock } from './world/props.js';
import { buildPier } from './world/pier.js';

export class World {
  constructor(engine, settings) {
    this.engine = engine;
    this.settings = settings;
    this.scene = engine.scene;
    this.props = [];
    this.colliders = [];   // 当たり判定用 box {min, max}
    this.timeOfDay = 14.0; // デフォルト14時
    this.timeSpeed = 0.02; // 1秒で 0.02時間
    this.water = null;
  }

  async build(progressCb) {
    const p = this.settings.preset;
    progressCb(0, '海岸の地形を生成中...');

    // 地形 (砂浜と土)
    const terrain = buildBeach(this.engine.renderer, p.geomDetail);
    this.scene.add(terrain);
    this.terrain = terrain;
    progressCb(0.15, '海を生成中...');

    // 海
    await this._buildWater();
    progressCb(0.35, '街並みを建設中...');

    // 街
    const city = buildCity(p.buildingCount, p.geomDetail);
    this.scene.add(city.group);
    this.colliders.push(...city.colliders);
    progressCb(0.6, '桟橋とビーチアセットを配置中...');

    // 桟橋
    const pier = buildPier();
    this.scene.add(pier);
    progressCb(0.7, 'ヤシの木を植林中...');

    // 椰子の木 (インスタンシングで大量配置)
    this._scatterPalms(p.treeCount);
    progressCb(0.85, '岩と植生を配置中...');

    // 岩
    this._scatterRocks(40);
    // 茂み
    this._scatterBushes(Math.floor(60 * p.foliage));

    progressCb(0.95, '光景を仕上げ中...');

    // 太陽の位置を更新
    this.engine.setSunByTime(this.timeOfDay);

    progressCb(1.0, '完了');
  }

  async _buildWater() {
    const p = this.settings.preset;
    const waterGeom = new THREE.PlaneGeometry(4000, 4000, 1, 1);
    if (p.water === 'flat') {
      const mat = new THREE.MeshStandardMaterial({
        color: 0x2a6a90, transparent: true, opacity: 0.85,
        metalness: 0.4, roughness: 0.3
      });
      this.water = new THREE.Mesh(waterGeom, mat);
    } else {
      // Water (Three.js examples)
      this.water = new Water(waterGeom, {
        textureWidth: 256, textureHeight: 256,
        waterNormals: this._makeWaterNormalTexture(),
        sunDirection: this.engine.sun.clone(),
        sunColor: 0xffffff,
        waterColor: 0x0e4a70,
        distortionScale: p.water === 'reflect' ? 4.5 : 3.0,
        fog: !!this.scene.fog,
        alpha: 0.92,
      });
    }
    this.water.rotation.x = -Math.PI / 2;
    this.water.position.y = 0;
    this.scene.add(this.water);
  }

  _makeWaterNormalTexture() {
    // 簡易ノーマルマップを動的生成
    const size = 128;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext('2d');
    const img = ctx.createImageData(size, size);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const i = (y * size + x) * 4;
        // 擬似的な波ノーマル
        const nx = Math.sin(x * 0.3) * Math.cos(y * 0.2);
        const ny = Math.cos(x * 0.2) * Math.sin(y * 0.4);
        img.data[i]   = 128 + nx * 60;
        img.data[i+1] = 128 + ny * 60;
        img.data[i+2] = 220;
        img.data[i+3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(8, 8);
    return tex;
  }

  _scatterPalms(count) {
    const palm = buildPalmTree();
    // インスタンスメッシュで葉と幹をまとめて配置
    const trunkGeom = palm.trunkGeom;
    const leafGeom = palm.leafGeom;
    const trunkMat = palm.trunkMat;
    const leafMat = palm.leafMat;

    const trunkInst = new THREE.InstancedMesh(trunkGeom, trunkMat, count);
    const leafInst = new THREE.InstancedMesh(leafGeom, leafMat, count * 6);
    trunkInst.castShadow = true;
    trunkInst.receiveShadow = false;
    leafInst.castShadow = true;

    const dummy = new THREE.Object3D();
    let leafIdx = 0;
    for (let i = 0; i < count; i++) {
      // ビーチ沿いに配置
      const angle = Math.random() * Math.PI * 2;
      const r = 60 + Math.random() * 180;
      // 街側に偏らせる
      const sideBias = Math.random() < 0.5 ? -1 : 1;
      const x = Math.cos(angle) * r * sideBias;
      const z = -40 + Math.random() * -200 * sideBias;
      const y = 0;
      const scale = 0.85 + Math.random() * 0.4;
      const ry = Math.random() * Math.PI * 2;

      dummy.position.set(x, y, z);
      dummy.rotation.set(0, ry, 0);
      dummy.scale.setScalar(scale);
      dummy.updateMatrix();
      trunkInst.setMatrixAt(i, dummy.matrix);

      // 葉を6枚 放射状に
      for (let k = 0; k < 6; k++) {
        const leafAngle = (k / 6) * Math.PI * 2 + Math.random() * 0.3;
        dummy.position.set(x, y + 8 * scale, z);
        dummy.rotation.set(-0.45, leafAngle, 0);
        dummy.scale.setScalar(scale * 1.0);
        dummy.updateMatrix();
        leafInst.setMatrixAt(leafIdx++, dummy.matrix);
      }
      this.colliders.push({
        type: 'cyl', x, z, r: 0.5,
      });
    }
    trunkInst.instanceMatrix.needsUpdate = true;
    leafInst.instanceMatrix.needsUpdate = true;
    this.scene.add(trunkInst);
    this.scene.add(leafInst);
    this.palms = { trunk: trunkInst, leaf: leafInst };
  }

  _scatterRocks(count) {
    for (let i = 0; i < count; i++) {
      const rock = buildRock();
      const angle = Math.random() * Math.PI * 2;
      const r = 30 + Math.random() * 80;
      rock.position.set(Math.cos(angle) * r, -0.5 + Math.random() * 1.5, -10 + Math.sin(angle) * r * 0.7);
      rock.rotation.y = Math.random() * Math.PI * 2;
      const s = 0.6 + Math.random() * 1.6;
      rock.scale.setScalar(s);
      rock.castShadow = true;
      rock.receiveShadow = true;
      this.scene.add(rock);
      this.colliders.push({ type: 'cyl', x: rock.position.x, z: rock.position.z, r: s * 1.2 });
    }
  }

  _scatterBushes(count) {
    for (let i = 0; i < count; i++) {
      const bush = buildBush();
      const x = (Math.random() - 0.5) * 400;
      const z = -30 + (Math.random() - 0.5) * 300;
      bush.position.set(x, 0, z);
      bush.castShadow = true;
      this.scene.add(bush);
    }
  }

  applySettings() {
    // 動的に再生成が必要な水なども
    const p = this.settings.preset;
    if (this.scene.fog) this.scene.fog.density = p.fogDensity;
  }

  update(dt, time) {
    // 時間進行
    this.timeOfDay += dt * this.timeSpeed;
    if (this.timeOfDay > 24) this.timeOfDay -= 24;
    if (this._lastSunUpdate === undefined || Math.abs(this.timeOfDay - this._lastSunUpdate) > 0.1) {
      this.engine.setSunByTime(this.timeOfDay);
      this._lastSunUpdate = this.timeOfDay;
    }

    // 水のアニメーション
    if (this.water && this.water.material && this.water.material.uniforms && this.water.material.uniforms['time']) {
      this.water.material.uniforms['time'].value += dt * 0.6;
    }
  }

  // 衝突 (簡易・円柱)
  isBlocked(x, z, radius = 0.4) {
    for (const c of this.colliders) {
      if (c.type === 'cyl') {
        const dx = x - c.x, dz = z - c.z;
        const rr = c.r + radius;
        if (dx*dx + dz*dz < rr * rr) return true;
      } else if (c.type === 'box') {
        if (x > c.min.x - radius && x < c.max.x + radius &&
            z > c.min.z - radius && z < c.max.z + radius) return true;
      }
    }
    return false;
  }
}
