// ============================================
// ONE COAST - Settings Manager
// ============================================
// 4段階の解像度プリセット + 詳細設定

export const QUALITY_PRESETS = {
  ultralow: {
    label: '超低',
    renderScale: 0.5,
    pixelRatioCap: 1.0,
    shadow: 'off',
    shadowMapSize: 0,
    aa: 'off',
    bloom: false,
    ssao: false,
    water: 'flat',
    foliage: 0.25,
    drawDistance: 400,
    fogDensity: 0.0025,
    targetFPS: 30,
    treeCount: 30,
    buildingCount: 8,
    npcCount: 6,
    skyMode: 'gradient',
    geomDetail: 0.4,
  },
  normal: {
    label: '普通',
    renderScale: 0.75,
    pixelRatioCap: 1.5,
    shadow: 'med',
    shadowMapSize: 1024,
    aa: 'fxaa',
    bloom: true,
    ssao: false,
    water: 'wave',
    foliage: 0.6,
    drawDistance: 800,
    fogDensity: 0.0018,
    targetFPS: 60,
    treeCount: 80,
    buildingCount: 18,
    npcCount: 14,
    skyMode: 'sky-simple',
    geomDetail: 0.7,
  },
  high: {
    label: '最高',
    renderScale: 1.0,
    pixelRatioCap: 2.0,
    shadow: 'high',
    shadowMapSize: 2048,
    aa: 'fxaa',
    bloom: true,
    ssao: false,
    water: 'wave',
    foliage: 0.85,
    drawDistance: 1400,
    fogDensity: 0.0012,
    targetFPS: 60,
    treeCount: 160,
    buildingCount: 32,
    npcCount: 22,
    skyMode: 'sky',
    geomDetail: 1.0,
  },
  ultra: {
    label: '超最高',
    renderScale: 1.3,
    pixelRatioCap: 2.5,
    shadow: 'ultra',
    shadowMapSize: 4096,
    aa: 'smaa',
    bloom: true,
    ssao: true,
    water: 'reflect',
    foliage: 1.0,
    drawDistance: 2000,
    fogDensity: 0.0009,
    targetFPS: 60,
    treeCount: 240,
    buildingCount: 48,
    npcCount: 30,
    skyMode: 'sky',
    geomDetail: 1.0,
  },
};

export class Settings {
  constructor() {
    this.quality = 'normal';
    this.preset = { ...QUALITY_PRESETS.normal };
    this.showFPS = true;
    this.useNPU = false;
    this.fogEnabled = true;
    this.cameraMode = 'third';  // third | first
  }

  load() {
    try {
      const saved = JSON.parse(localStorage.getItem('onecoast_settings') || '{}');
      if (saved.quality && QUALITY_PRESETS[saved.quality]) {
        this.applyQuality(saved.quality);
      }
      if (typeof saved.showFPS === 'boolean') this.showFPS = saved.showFPS;
      if (typeof saved.useNPU === 'boolean') this.useNPU = saved.useNPU;
      if (typeof saved.fogEnabled === 'boolean') this.fogEnabled = saved.fogEnabled;
      if (saved.overrides) Object.assign(this.preset, saved.overrides);
    } catch (e) {}
  }

  save() {
    try {
      localStorage.setItem('onecoast_settings', JSON.stringify({
        quality: this.quality,
        showFPS: this.showFPS,
        useNPU: this.useNPU,
        fogEnabled: this.fogEnabled,
      }));
    } catch (e) {}
  }

  applyQuality(quality) {
    if (!QUALITY_PRESETS[quality]) return;
    this.quality = quality;
    this.preset = { ...QUALITY_PRESETS[quality] };
    this.save();
  }

  override(key, value) {
    this.preset[key] = value;
  }
}
