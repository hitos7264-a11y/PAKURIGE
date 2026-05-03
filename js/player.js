// ============================================
// ONE COAST - Player Character
// ============================================
import * as THREE from 'three';

export class Player {
  constructor(engine, world) {
    this.engine = engine;
    this.world = world;
    this.mesh = null;
    this.velocity = new THREE.Vector3();
    this.position = new THREE.Vector3(0, 4.2, -50);
    this.facing = 0; // ヨー
    this.isRunning = false;
    this.isOnGround = true;
    this.jumpCooldown = 0;
    this.stamina = 100;
    this.hp = 100;
    this.height = 1.8;
    this._walkPhase = 0;
  }

  async init() {
    this.mesh = makeCharacter('player', 0xffffff, 0x2a2a3a);
    this.mesh.position.copy(this.position);
    this.engine.scene.add(this.mesh);
  }

  update(dt) {
    // 重力
    if (!this.isOnGround) {
      this.velocity.y -= 25 * dt;
    }

    // 摩擦
    this.velocity.x *= 0.85;
    this.velocity.z *= 0.85;

    // 移動 (衝突チェック)
    const nx = this.position.x + this.velocity.x * dt;
    const nz = this.position.z + this.velocity.z * dt;

    if (!this.world.isBlocked(nx, this.position.z, 0.5)) this.position.x = nx;
    else this.velocity.x = 0;
    if (!this.world.isBlocked(this.position.x, nz, 0.5)) this.position.z = nz;
    else this.velocity.z = 0;

    this.position.y += this.velocity.y * dt;

    // 地面 (非常に簡易: 街側は y=4, ビーチは y=0)
    const groundY = this._groundHeightAt(this.position.x, this.position.z);
    if (this.position.y <= groundY + 0.01) {
      this.position.y = groundY;
      this.velocity.y = 0;
      this.isOnGround = true;
    } else {
      this.isOnGround = false;
    }

    // メッシュ反映
    this.mesh.position.copy(this.position);
    this.mesh.rotation.y = this.facing;

    // 歩行アニメ (足を振る)
    const speedXZ = Math.hypot(this.velocity.x, this.velocity.z);
    if (speedXZ > 0.3) {
      this._walkPhase += dt * (this.isRunning ? 14 : 9);
      const swing = Math.sin(this._walkPhase) * (this.isRunning ? 0.7 : 0.5);
      if (this.mesh.userData.legL) this.mesh.userData.legL.rotation.x = swing;
      if (this.mesh.userData.legR) this.mesh.userData.legR.rotation.x = -swing;
      if (this.mesh.userData.armL) this.mesh.userData.armL.rotation.x = -swing * 0.7;
      if (this.mesh.userData.armR) this.mesh.userData.armR.rotation.x = swing * 0.7;
    } else {
      ['legL','legR','armL','armR'].forEach(k => {
        if (this.mesh.userData[k]) this.mesh.userData[k].rotation.x *= 0.85;
      });
    }

    // スタミナ
    if (this.isRunning && speedXZ > 0.5) {
      this.stamina = Math.max(0, this.stamina - dt * 18);
      if (this.stamina < 1) this.isRunning = false;
    } else {
      this.stamina = Math.min(100, this.stamina + dt * 12);
    }

    if (this.jumpCooldown > 0) this.jumpCooldown -= dt;
  }

  _groundHeightAt(x, z) {
    // 街側 (z<-60) は 4、ビーチは 0、緩やかに繋ぐ
    if (z < -64) return 4;
    if (z > -56) return 0;
    return 4 - ((-z - 56) / 8) * -1 * 0; // 簡略
  }

  move(forward, right, dt, run) {
    const speed = run ? 8 : 4;
    const dirX = Math.sin(this.facing) * forward + Math.cos(this.facing) * right;
    const dirZ = Math.cos(this.facing) * forward - Math.sin(this.facing) * right;
    this.velocity.x += dirX * speed * dt * 8;
    this.velocity.z += dirZ * speed * dt * 8;
    // 上限
    const maxV = run ? 9 : 5;
    const v2 = this.velocity.x*this.velocity.x + this.velocity.z*this.velocity.z;
    if (v2 > maxV*maxV) {
      const s = maxV / Math.sqrt(v2);
      this.velocity.x *= s; this.velocity.z *= s;
    }
    this.isRunning = run && (Math.abs(forward) + Math.abs(right) > 0.1) && this.stamina > 0;
  }

  jump() {
    if (this.isOnGround && this.jumpCooldown <= 0) {
      this.velocity.y = 8.5;
      this.isOnGround = false;
      this.jumpCooldown = 0.4;
    }
  }

  setFacing(yaw) {
    this.facing = yaw;
  }
}

// ローポリ人型キャラクター
function makeCharacter(label, shirtColor, pantsColor) {
  const g = new THREE.Group();
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xffd6b0, roughness: 0.7 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.8 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: pantsColor, roughness: 0.85 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0x222226, roughness: 0.7 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x2a1a10, roughness: 0.8 });

  // 胴体
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.85, 0.4), shirtMat);
  torso.position.y = 1.1;
  torso.castShadow = true;
  g.add(torso);

  // 腰
  const hips = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.25, 0.38), pantsMat);
  hips.position.y = 0.62;
  hips.castShadow = true;
  g.add(hips);

  // 頭
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.5, 0.42), skinMat);
  head.position.y = 1.78;
  head.castShadow = true;
  g.add(head);

  // 髪
  const hair = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.18, 0.46), hairMat);
  hair.position.y = 2.0;
  g.add(hair);

  // 腕
  const armL = new THREE.Group();
  const armLMesh = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.8, 0.22), shirtMat);
  armLMesh.position.y = -0.4;
  armLMesh.castShadow = true;
  armL.add(armLMesh);
  armL.position.set(-0.45, 1.5, 0);
  g.add(armL);

  const armR = armL.clone();
  armR.position.x = 0.45;
  g.add(armR);

  // 脚
  const legL = new THREE.Group();
  const legLMesh = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.85, 0.25), pantsMat);
  legLMesh.position.y = -0.42;
  legLMesh.castShadow = true;
  legL.add(legLMesh);
  // 靴
  const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.12, 0.36), shoeMat);
  shoe.position.set(0, -0.86, 0.06);
  legL.add(shoe);
  legL.position.set(-0.18, 0.5, 0);
  g.add(legL);

  const legR = legL.clone();
  legR.position.x = 0.18;
  g.add(legR);

  g.userData = { armL, armR, legL, legR, head };
  return g;
}

export { makeCharacter };
