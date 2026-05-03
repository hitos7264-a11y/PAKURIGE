// ============================================
// ONE COAST - Main Entry Point (ESM)
// ============================================
import { Settings } from './settings.js';
import { UI } from './ui.js';
import { Engine } from './engine.js';
import { World } from './world.js';
import { Player } from './player.js';
import { Controls } from './controls.js';
import { NPCManager } from './npc.js';
import { HUD } from './hud.js';
import { detectNPU } from './npu.js';

const Game = {
  settings: null,
  ui: null,
  engine: null,
  world: null,
  player: null,
  controls: null,
  npcs: null,
  hud: null,
  state: 'boot',  // boot | title | loading | playing | paused
  paused: false,
};
window.Game = Game;

(async function bootstrap() {
  try {
    // 1) 設定の初期化
    Game.settings = new Settings();
    Game.settings.load();

    // 2) UI イベントの初期化
    Game.ui = new UI(Game);
    Game.ui.init();

    // 3) NPU 検出 (実験的) — WebNN 等でハングする端末向けにタイムアウト
    const npuInfo = await Promise.race([
      detectNPU(),
      new Promise((resolve) =>
        setTimeout(() => resolve({
          webgpu: false, webnn: false, backend: 'cpu', available: false,
          timedOut: true,
        }), 3000)
      ),
    ]);
    Game.npuInfo = npuInfo;
    Game.ui.setNPUStatus(npuInfo);

    // 4) ローディング演出 → タイトル
    await Game.ui.runBootSequence();
    Game.ui.showTitle();
    Game.state = 'title';
  } catch (e) {
    console.error(e);
    const st = document.getElementById('loading-status');
    if (st) st.textContent = '起動エラー: ' + (e.message || String(e));
  }
})();

// タイトルからゲーム開始
window.startGame = async function() {
  try {
    Game.state = 'loading';
    Game.ui.showLoading();
    await Game.ui.setLoadingProgress(0, 'シーンを構築中...');

    // エンジン
    Game.engine = new Engine(document.getElementById('game-canvas'), Game.settings);
    await Game.engine.init();
    await Game.ui.setLoadingProgress(15, '空と大気を生成中...');

    // ワールド
    Game.world = new World(Game.engine, Game.settings);
    await Game.world.build((p, msg) => Game.ui.setLoadingProgress(15 + p * 0.65, msg));
    await Game.ui.setLoadingProgress(80, 'プレイヤーを配置中...');

    // プレイヤー
    Game.player = new Player(Game.engine, Game.world);
    await Game.player.init();
    await Game.ui.setLoadingProgress(88, 'NPCを生成中...');

    // NPC
    Game.npcs = new NPCManager(Game.engine, Game.world, Game.player);
    Game.npcs.spawnAll();
    await Game.ui.setLoadingProgress(94, '操作系をセットアップ中...');

    // 操作
    Game.controls = new Controls(Game.engine, Game.player, Game.settings);
    Game.controls.init();

    // HUD
    Game.hud = new HUD(Game);
    Game.hud.init();

    await Game.ui.setLoadingProgress(100, '準備完了');
    await new Promise(r => setTimeout(r, 400));

    Game.ui.hideLoading();
    Game.ui.hideTitle();
    Game.ui.showGame();

    Game.state = 'playing';
    Game.engine.start(loop);
    Game.ui.flashCenter('SUNSET BAY');
  } catch (e) {
    console.error(e);
    Game.ui.showLoading();
    await Game.ui.setLoadingProgress(0, '読み込み失敗: ' + (e.message || String(e)));
    Game.state = 'title';
    setTimeout(() => {
      Game.ui.hideLoading();
      Game.ui.showTitle();
    }, 3500);
  }
};

// メインループ
function loop(dt, time) {
  if (Game.paused) return;
  Game.controls.update(dt);
  Game.player.update(dt);
  Game.npcs.update(dt);
  Game.world.update(dt, time);
  Game.engine.updateCamera(Game.player, Game.controls);
  Game.hud.update(dt);
}

window.pauseGame = function() {
  Game.paused = true;
  document.getElementById('pause-screen').classList.remove('hidden');
};
window.resumeGame = function() {
  Game.paused = false;
  document.getElementById('pause-screen').classList.add('hidden');
};
window.quitToTitle = function() {
  location.reload();
};
