// ============================================
// ONE COAST - UI Manager
// ============================================

const TIPS = [
  'スワイプでカメラを回転、左下のジョイスティックで移動できます',
  '走るボタンを押し続けるとスタミナが減ります',
  'NPCに近づくと話しかけられます',
  '時間帯によって空の色が変化します',
  '波の音や潮風の演出を楽しんでください',
  '解像度プリセットは設定画面でいつでも変更できます',
  '「超最高」設定はハイエンド端末向けです',
  '一人称/三人称はカメラボタンで切替可能',
];

export class UI {
  constructor(game) { this.game = game; }

  init() {
    // タイトルメニューのボタン
    document.getElementById('btn-start-game').onclick = () => window.startGame();
    document.getElementById('btn-open-settings').onclick = () => this.openModal('settings-screen');
    document.getElementById('btn-open-controls').onclick = () => this.openModal('controls-screen');
    document.getElementById('btn-open-credits').onclick = () => this.openModal('credits-screen');

    document.querySelectorAll('[data-close]').forEach(btn => {
      btn.onclick = () => this.closeModal(btn.dataset.close);
    });

    // 解像度プリセット
    document.querySelectorAll('.quality-btn').forEach(btn => {
      btn.onclick = () => {
        document.querySelectorAll('.quality-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        const q = btn.dataset.quality;
        this.game.settings.applyQuality(q);
        if (this.game.engine) this.game.engine.applySettings();
        if (this.game.world) this.game.world.applySettings();
      };
      if (btn.dataset.quality === this.game.settings.quality) btn.classList.add('active');
      else btn.classList.remove('active');
    });

    // 詳細設定の双方向バインド
    const ddInput = document.getElementById('opt-drawdist');
    ddInput.value = this.game.settings.preset.drawDistance;
    document.getElementById('val-drawdist').textContent = ddInput.value + 'm';
    ddInput.oninput = () => {
      document.getElementById('val-drawdist').textContent = ddInput.value + 'm';
      this.game.settings.override('drawDistance', parseInt(ddInput.value));
      if (this.game.engine) this.game.engine.applySettings();
    };

    const fol = document.getElementById('opt-foliage');
    fol.value = Math.round(this.game.settings.preset.foliage * 100);
    document.getElementById('val-foliage').textContent = fol.value + '%';
    fol.oninput = () => {
      document.getElementById('val-foliage').textContent = fol.value + '%';
      this.game.settings.override('foliage', parseInt(fol.value) / 100);
    };

    const sh = document.getElementById('opt-shadow');
    sh.value = this.game.settings.preset.shadow;
    sh.onchange = () => {
      this.game.settings.override('shadow', sh.value);
      if (this.game.engine) this.game.engine.applySettings();
    };

    const aa = document.getElementById('opt-aa');
    aa.value = this.game.settings.preset.aa;
    aa.onchange = () => {
      this.game.settings.override('aa', aa.value);
      if (this.game.engine) this.game.engine.applySettings();
    };

    const bl = document.getElementById('opt-bloom');
    bl.checked = this.game.settings.preset.bloom;
    bl.onchange = () => {
      this.game.settings.override('bloom', bl.checked);
      if (this.game.engine) this.game.engine.applySettings();
    };

    const ssao = document.getElementById('opt-ssao');
    ssao.checked = this.game.settings.preset.ssao;
    ssao.onchange = () => {
      this.game.settings.override('ssao', ssao.checked);
      if (this.game.engine) this.game.engine.applySettings();
    };

    const water = document.getElementById('opt-water');
    water.value = this.game.settings.preset.water;
    water.onchange = () => {
      this.game.settings.override('water', water.value);
    };

    const fog = document.getElementById('opt-fog');
    fog.checked = this.game.settings.fogEnabled;
    fog.onchange = () => {
      this.game.settings.fogEnabled = fog.checked;
      if (this.game.engine) this.game.engine.applySettings();
    };

    const fps = document.getElementById('opt-fps');
    fps.checked = this.game.settings.showFPS;
    fps.onchange = () => {
      this.game.settings.showFPS = fps.checked;
      document.getElementById('fps-panel').style.display = fps.checked ? 'block' : 'none';
    };

    const npu = document.getElementById('opt-npu');
    npu.checked = this.game.settings.useNPU;
    npu.onchange = () => { this.game.settings.useNPU = npu.checked; };

    // ポーズ
    document.getElementById('btn-pause').onclick = () => window.pauseGame();
    document.getElementById('btn-resume').onclick = () => window.resumeGame();
    document.getElementById('btn-pause-settings').onclick = () => this.openModal('settings-screen');
    document.getElementById('btn-quit').onclick = () => window.quitToTitle();

    // デバイス情報
    const ua = navigator.userAgent;
    let device = 'PC';
    if (/iPhone|iPad|iPod/.test(ua)) device = 'iOS';
    else if (/Android/.test(ua)) device = 'Android';
    document.getElementById('device-info').textContent =
      `${device} · ${screen.width}×${screen.height} · ${navigator.hardwareConcurrency || '?'}cores`;
  }

  setNPUStatus(info) {
    const el = document.getElementById('npu-status');
    if (info.webnn && info.backend === 'webnn-npu') {
      el.textContent = '✓ NPU検出';
      el.style.color = '#7eff8a';
    } else if (info.webgpu) {
      el.textContent = '○ WebGPU利用可';
      el.style.color = '#ffd966';
    } else {
      el.textContent = '× CPUフォールバック';
      el.style.color = '#ff8a8a';
    }
  }

  openModal(id) { document.getElementById(id).classList.remove('hidden'); }
  closeModal(id) { document.getElementById(id).classList.add('hidden'); }

  showTitle() { document.getElementById('title-screen').classList.remove('hidden'); }
  hideTitle() { document.getElementById('title-screen').classList.add('hidden'); }
  showLoading() { document.getElementById('loading-screen').classList.remove('hidden'); }
  hideLoading() { document.getElementById('loading-screen').classList.add('hidden'); }
  showGame() { document.getElementById('game-container').classList.remove('hidden'); }

  async setLoadingProgress(percent, status) {
    document.getElementById('loading-bar-fill').style.width = percent + '%';
    document.getElementById('loading-percent').textContent = Math.round(percent) + '%';
    if (status) document.getElementById('loading-status').textContent = status;
    await new Promise(r => setTimeout(r, 30));
  }

  async runBootSequence() {
    const tipEl = document.getElementById('loading-tip');
    let tipIdx = 0;
    const tipTimer = setInterval(() => {
      tipIdx = (tipIdx + 1) % TIPS.length;
      tipEl.style.opacity = '0';
      setTimeout(() => { tipEl.textContent = 'TIP: ' + TIPS[tipIdx]; tipEl.style.opacity = '1'; }, 300);
    }, 3000);
    tipEl.style.transition = 'opacity 0.3s';

    const steps = [
      [10, 'WebGL2 コンテキストを確認中...'],
      [25, 'シェーダー対応をチェック中...'],
      [40, 'メモリを確保中...'],
      [60, 'NPU/WebGPU を検出中...'],
      [80, 'アセットマニフェストを読込中...'],
      [100, '完了'],
    ];
    for (const [p, s] of steps) {
      await this.setLoadingProgress(p, s);
      await new Promise(r => setTimeout(r, 250));
    }
    clearInterval(tipTimer);
    await new Promise(r => setTimeout(r, 200));
    this.hideLoading();
  }

  flashCenter(text) {
    const el = document.getElementById('center-message');
    el.textContent = text;
    el.classList.remove('hidden');
    el.style.animation = 'none';
    void el.offsetWidth;
    el.style.animation = 'centerFade 3s ease forwards';
    setTimeout(() => el.classList.add('hidden'), 3100);
  }
}
