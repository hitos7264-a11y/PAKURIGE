// ============================================
// ONE COAST - 3D Engine Core (Three.js)
// ============================================
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { FXAAShader } from 'three/addons/shaders/FXAAShader.js';
import { SMAAPass } from 'three/addons/postprocessing/SMAAPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { Sky } from 'three/addons/objects/Sky.js';

export class Engine {
  constructor(canvas, settings) {
    this.canvas = canvas;
    this.settings = settings;
    this.clock = new THREE.Clock();
    this.scene = null;
    this.camera = null;
    this.renderer = null;
    this.composer = null;
    this.passes = {};
    this.sun = new THREE.Vector3();
    this.cameraRig = { yaw: 0, pitch: -0.2, distance: 6, mode: 'third' };
    this._stats = { tris: 0, calls: 0, fps: 0 };
    this._fpsAccum = 0;
    this._fpsFrames = 0;
    this._frame = 0;
  }

  async init() {
    const p = this.settings.preset;

    // Scene
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x87b9d8);
    if (this.settings.fogEnabled) {
      this.scene.fog = new THREE.FogExp2(0xc8d8e8, p.fogDensity);
    }

    // Camera
    this.camera = new THREE.PerspectiveCamera(
      62, window.innerWidth / window.innerHeight, 0.1, p.drawDistance
    );
    this.camera.position.set(0, 8, 14);

    // Renderer
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: false,
      powerPreference: 'high-performance',
      stencil: false,
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.0;
    this.renderer.shadowMap.enabled = (p.shadow !== 'off');
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this._applyPixelRatio();

    // Lights
    this.ambient = new THREE.HemisphereLight(0xbfd8ff, 0x6a5a48, 0.55);
    this.scene.add(this.ambient);

    this.dirLight = new THREE.DirectionalLight(0xfff0d8, 1.4);
    this.dirLight.position.set(80, 120, 60);
    this.dirLight.castShadow = (p.shadow !== 'off');
    this._configureShadow();
    this.scene.add(this.dirLight);
    this.scene.add(this.dirLight.target);

    // Sky
    this._buildSky();

    // Postprocessing
    this._buildComposer();

    // Resize
    window.addEventListener('resize', () => this.onResize());
    this.onResize();
  }

  _applyPixelRatio() {
    const p = this.settings.preset;
    const dpr = Math.min(window.devicePixelRatio || 1, p.pixelRatioCap);
    this.renderer.setPixelRatio(dpr * p.renderScale);
  }

  _configureShadow() {
    const p = this.settings.preset;
    if (p.shadow === 'off') {
      this.dirLight.castShadow = false;
      return;
    }
    const size = p.shadowMapSize;
    this.dirLight.castShadow = true;
    this.dirLight.shadow.mapSize.set(size, size);
    const d = 80;
    this.dirLight.shadow.camera.left = -d;
    this.dirLight.shadow.camera.right = d;
    this.dirLight.shadow.camera.top = d;
    this.dirLight.shadow.camera.bottom = -d;
    this.dirLight.shadow.camera.near = 1;
    this.dirLight.shadow.camera.far = 300;
    this.dirLight.shadow.bias = -0.0005;
    this.dirLight.shadow.normalBias = 0.05;
  }

  _buildSky() {
    const p = this.settings.preset;
    if (p.skyMode === 'gradient') {
      // 軽量グラデーション空
      const geom = new THREE.SphereGeometry(2000, 16, 12);
      const mat = new THREE.ShaderMaterial({
        side: THREE.BackSide,
        uniforms: {
          topColor: { value: new THREE.Color(0x4a90d9) },
          bottomColor: { value: new THREE.Color(0xffd9b8) },
          offset: { value: 200 },
          exponent: { value: 0.6 }
        },
        vertexShader: `varying vec3 vWorldPosition;
          void main() {
            vec4 wp = modelMatrix * vec4(position, 1.0);
            vWorldPosition = wp.xyz;
            gl_Position = projectionMatrix * viewMatrix * wp;
          }`,
        fragmentShader: `uniform vec3 topColor;
          uniform vec3 bottomColor;
          uniform float offset;
          uniform float exponent;
          varying vec3 vWorldPosition;
          void main() {
            float h = normalize(vWorldPosition + offset).y;
            gl_FragColor = vec4(mix(bottomColor, topColor, max(pow(max(h, 0.0), exponent), 0.0)), 1.0);
          }`
      });
      this.skyMesh = new THREE.Mesh(geom, mat);
      this.scene.add(this.skyMesh);
      this.sun.set(0.5, 0.7, 0.5).normalize();
    } else {
      // 本格 Sky シェーダー
      this.sky = new Sky();
      this.sky.scale.setScalar(8000);
      this.scene.add(this.sky);
      const u = this.sky.material.uniforms;
      u['turbidity'].value = 6;
      u['rayleigh'].value = 2.5;
      u['mieCoefficient'].value = 0.005;
      u['mieDirectionalG'].value = 0.85;
      this.setSunByTime(14.0); // デフォルト14時
    }
  }

  setSunByTime(hour) {
    // hour 0..24 → 太陽の高度・方位
    const t = (hour - 6) / 12; // 0=日の出, 0.5=正午, 1=日没
    const elevation = Math.sin(t * Math.PI) * 70 + (t < 0 || t > 1 ? -10 : 5);
    const azimuth = -50 + t * 100;
    const phi = THREE.MathUtils.degToRad(90 - elevation);
    const theta = THREE.MathUtils.degToRad(azimuth);
    this.sun.setFromSphericalCoords(1, phi, theta);

    if (this.sky) {
      this.sky.material.uniforms['sunPosition'].value.copy(this.sun);
    }
    this.dirLight.position.copy(this.sun).multiplyScalar(150);
    this.dirLight.target.position.set(0, 0, 0);

    // 時間帯による色調
    const dayBlend = THREE.MathUtils.clamp((elevation + 6) / 30, 0, 1);
    const sunColor = new THREE.Color().lerpColors(
      new THREE.Color(0xff7a3a),
      new THREE.Color(0xfff0d8),
      dayBlend
    );
    this.dirLight.color.copy(sunColor);
    this.dirLight.intensity = 0.4 + dayBlend * 1.2;
    this.ambient.intensity = 0.25 + dayBlend * 0.4;
    this.renderer.toneMappingExposure = 0.6 + dayBlend * 0.6;
  }

  _buildComposer() {
    const p = this.settings.preset;
    this.composer = new EffectComposer(this.renderer);
    const renderPass = new RenderPass(this.scene, this.camera);
    this.composer.addPass(renderPass);
    this.passes.render = renderPass;

    if (p.bloom) {
      const bloomStrength = (p.label === '超最高') ? 0.7 : 0.45;
      const bloom = new UnrealBloomPass(
        new THREE.Vector2(window.innerWidth, window.innerHeight),
        bloomStrength, 0.7, 0.85
      );
      this.composer.addPass(bloom);
      this.passes.bloom = bloom;
    }

    if (p.aa === 'fxaa') {
      const fxaa = new ShaderPass(FXAAShader);
      this.composer.addPass(fxaa);
      this.passes.fxaa = fxaa;
    } else if (p.aa === 'smaa') {
      const smaa = new SMAAPass(window.innerWidth, window.innerHeight);
      this.composer.addPass(smaa);
      this.passes.smaa = smaa;
    }

    const output = new OutputPass();
    this.composer.addPass(output);
    this.passes.output = output;
  }

  applySettings() {
    const p = this.settings.preset;
    this._applyPixelRatio();
    this.renderer.shadowMap.enabled = (p.shadow !== 'off');
    this._configureShadow();

    if (this.scene.fog && this.settings.fogEnabled) {
      this.scene.fog.density = p.fogDensity;
    } else if (this.settings.fogEnabled) {
      this.scene.fog = new THREE.FogExp2(0xc8d8e8, p.fogDensity);
    } else {
      this.scene.fog = null;
    }
    this.camera.far = p.drawDistance;
    this.camera.updateProjectionMatrix();

    // ポストプロセス再構築
    while (this.composer.passes.length > 0) {
      this.composer.removePass(this.composer.passes[0]);
    }
    this._buildComposer();
    this.onResize();

    document.getElementById('q-val').textContent = this.settings.quality;
  }

  onResize() {
    const w = window.innerWidth, h = window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
    if (this.composer) {
      this.composer.setSize(w, h);
      if (this.passes.fxaa) {
        const dpr = this.renderer.getPixelRatio();
        this.passes.fxaa.material.uniforms['resolution'].value.set(1/(w*dpr), 1/(h*dpr));
      }
    }
  }

  updateCamera(player, controls) {
    const rig = this.cameraRig;
    const target = player.mesh.position;
    if (rig.mode === 'first') {
      const head = target.clone().add(new THREE.Vector3(0, 1.6, 0));
      this.camera.position.copy(head);
      const look = new THREE.Vector3(
        Math.sin(rig.yaw) * Math.cos(rig.pitch),
        Math.sin(rig.pitch),
        Math.cos(rig.yaw) * Math.cos(rig.pitch)
      );
      this.camera.lookAt(head.clone().add(look));
    } else {
      const offset = new THREE.Vector3(
        Math.sin(rig.yaw) * Math.cos(rig.pitch) * rig.distance,
        Math.sin(rig.pitch) * rig.distance + 2.4,
        Math.cos(rig.yaw) * Math.cos(rig.pitch) * rig.distance
      );
      const desired = target.clone().add(offset);
      this.camera.position.lerp(desired, 0.18);
      const lookAt = target.clone().add(new THREE.Vector3(0, 1.4, 0));
      this.camera.lookAt(lookAt);
    }
  }

  start(loopFn) {
    const tick = () => {
      const dt = Math.min(this.clock.getDelta(), 0.1);
      const time = this.clock.elapsedTime;
      this._frame++;
      this._fpsAccum += dt;
      this._fpsFrames++;
      if (this._fpsAccum >= 0.5) {
        this._stats.fps = Math.round(this._fpsFrames / this._fpsAccum);
        this._stats.tris = this.renderer.info.render.triangles;
        this._stats.calls = this.renderer.info.render.calls;
        this._fpsAccum = 0;
        this._fpsFrames = 0;
        if (this.settings.showFPS) {
          document.getElementById('fps-val').textContent = this._stats.fps;
          document.getElementById('tri-val').textContent = this._stats.tris.toLocaleString();
          document.getElementById('call-val').textContent = this._stats.calls;
          document.getElementById('q-val').textContent = this.settings.quality;
        }
      }
      loopFn(dt, time);
      this.composer.render(dt);
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
}
