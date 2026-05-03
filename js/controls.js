// ============================================
// ONE COAST - Input Controls (Touch + Keyboard)
// ============================================
import * as THREE from 'three';

export class Controls {
  constructor(engine, player, settings) {
    this.engine = engine;
    this.player = player;
    this.settings = settings;
    this.move = { x: 0, y: 0 };  // -1..1
    this.run = false;
    this.keys = {};
    this.touchLook = null; // { id, lastX, lastY }
  }

  init() {
    this._initJoystick();
    this._initActionButtons();
    this._initLookSwipe();
    this._initKeyboard();
  }

  _initJoystick() {
    const zone = document.getElementById('joystick-zone');
    const base = document.getElementById('joystick-base');
    const knob = document.getElementById('joystick-knob');
    let activeId = null;
    let baseX = 0, baseY = 0;
    const radius = 50;

    const onStart = (e) => {
      const t = e.changedTouches ? e.changedTouches[0] : e;
      activeId = e.changedTouches ? t.identifier : 'mouse';
      const rect = base.getBoundingClientRect();
      // タッチ位置をベース中心に
      base.style.left = (t.clientX - 65) + 'px';
      base.style.bottom = (window.innerHeight - t.clientY - 65) + 'px';
      baseX = t.clientX;
      baseY = t.clientY;
      base.style.opacity = '1';
      e.preventDefault();
    };

    const onMove = (e) => {
      if (activeId === null) return;
      let t;
      if (e.changedTouches) {
        for (const c of e.changedTouches) if (c.identifier === activeId) t = c;
        if (!t) return;
      } else {
        t = e;
      }
      let dx = t.clientX - baseX;
      let dy = t.clientY - baseY;
      const dist = Math.hypot(dx, dy);
      if (dist > radius) {
        dx = dx / dist * radius;
        dy = dy / dist * radius;
      }
      knob.style.transform = `translate(${dx}px, ${dy}px)`;
      this.move.x = dx / radius;
      this.move.y = dy / radius; // 画面下方向＝後退
      e.preventDefault();
    };

    const onEnd = (e) => {
      if (activeId === null) return;
      if (e.changedTouches) {
        let found = false;
        for (const c of e.changedTouches) if (c.identifier === activeId) found = true;
        if (!found) return;
      }
      activeId = null;
      knob.style.transform = '';
      this.move.x = 0;
      this.move.y = 0;
      // ベースを元の位置へ
      base.style.left = '';
      base.style.bottom = '';
    };

    zone.addEventListener('touchstart', onStart, { passive: false });
    zone.addEventListener('touchmove', onMove, { passive: false });
    zone.addEventListener('touchend', onEnd);
    zone.addEventListener('touchcancel', onEnd);
    zone.addEventListener('mousedown', onStart);
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onEnd);
  }

  _initActionButtons() {
    const jumpBtn = document.getElementById('btn-jump');
    jumpBtn.addEventListener('touchstart', (e) => { this.player.jump(); e.preventDefault(); });
    jumpBtn.addEventListener('mousedown', () => this.player.jump());

    const dashBtn = document.getElementById('btn-dash');
    const setDash = (v) => { this.run = v; dashBtn.classList.toggle('held', v); };
    dashBtn.addEventListener('touchstart', (e) => { setDash(true); e.preventDefault(); });
    dashBtn.addEventListener('touchend',   () => setDash(false));
    dashBtn.addEventListener('mousedown',  () => setDash(true));
    dashBtn.addEventListener('mouseup',    () => setDash(false));
    dashBtn.addEventListener('mouseleave', () => setDash(false));

    const camBtn = document.getElementById('btn-camera');
    camBtn.addEventListener('click', () => {
      this.engine.cameraRig.mode = (this.engine.cameraRig.mode === 'first') ? 'third' : 'first';
    });

    const interactBtn = document.getElementById('btn-interact');
    interactBtn.addEventListener('click', () => {
      const ev = new CustomEvent('player-interact');
      window.dispatchEvent(ev);
    });
  }

  _initLookSwipe() {
    const canvas = document.getElementById('game-canvas');
    let lookId = null;
    let lastX = 0, lastY = 0;

    const isJoystickArea = (x, y) => x < window.innerWidth / 2 && y > window.innerHeight - 220;
    const isActionArea = (x, y) => x > window.innerWidth - 200 && y > window.innerHeight - 220;

    const onStart = (e) => {
      const t = e.changedTouches ? e.changedTouches[0] : e;
      if (isJoystickArea(t.clientX, t.clientY) || isActionArea(t.clientX, t.clientY)) return;
      if (lookId !== null) return;
      lookId = e.changedTouches ? t.identifier : 'mouse';
      lastX = t.clientX; lastY = t.clientY;
    };
    const onMove = (e) => {
      if (lookId === null) return;
      let t;
      if (e.changedTouches) {
        for (const c of e.changedTouches) if (c.identifier === lookId) t = c;
        if (!t) return;
      } else {
        t = e;
      }
      const dx = t.clientX - lastX;
      const dy = t.clientY - lastY;
      lastX = t.clientX; lastY = t.clientY;
      const sens = 0.005;
      this.engine.cameraRig.yaw -= dx * sens;
      this.engine.cameraRig.pitch = Math.max(-0.8, Math.min(0.4, this.engine.cameraRig.pitch - dy * sens));
    };
    const onEnd = (e) => {
      if (lookId === null) return;
      if (e.changedTouches) {
        let found = false;
        for (const c of e.changedTouches) if (c.identifier === lookId) found = true;
        if (!found) return;
      }
      lookId = null;
    };

    canvas.addEventListener('touchstart', onStart, { passive: true });
    canvas.addEventListener('touchmove', onMove, { passive: true });
    canvas.addEventListener('touchend', onEnd);
    canvas.addEventListener('touchcancel', onEnd);

    // PC マウス
    let mouseDown = false;
    canvas.addEventListener('mousedown', (e) => { mouseDown = true; lastX = e.clientX; lastY = e.clientY; });
    window.addEventListener('mouseup', () => { mouseDown = false; });
    window.addEventListener('mousemove', (e) => {
      if (!mouseDown) return;
      const dx = e.clientX - lastX, dy = e.clientY - lastY;
      lastX = e.clientX; lastY = e.clientY;
      this.engine.cameraRig.yaw -= dx * 0.004;
      this.engine.cameraRig.pitch = Math.max(-0.8, Math.min(0.4, this.engine.cameraRig.pitch - dy * 0.004));
    });

    // ホイールでズーム
    canvas.addEventListener('wheel', (e) => {
      this.engine.cameraRig.distance = Math.max(2, Math.min(14, this.engine.cameraRig.distance + e.deltaY * 0.01));
    }, { passive: true });
  }

  _initKeyboard() {
    window.addEventListener('keydown', (e) => {
      this.keys[e.key.toLowerCase()] = true;
      if (e.key === ' ') this.player.jump();
      if (e.key === 'Shift') this.run = true;
      if (e.key === 'v' || e.key === 'V') {
        this.engine.cameraRig.mode = (this.engine.cameraRig.mode === 'first') ? 'third' : 'first';
      }
      if (e.key === 'e' || e.key === 'E') window.dispatchEvent(new CustomEvent('player-interact'));
      if (e.key === 'Escape') {
        if (window.Game.paused) window.resumeGame(); else window.pauseGame();
      }
    });
    window.addEventListener('keyup', (e) => {
      this.keys[e.key.toLowerCase()] = false;
      if (e.key === 'Shift') this.run = false;
    });
  }

  update(dt) {
    // キーボード入力
    let kx = 0, ky = 0;
    if (this.keys['w']) ky -= 1;
    if (this.keys['s']) ky += 1;
    if (this.keys['a']) kx -= 1;
    if (this.keys['d']) kx += 1;

    const mx = this.move.x + kx;
    const my = this.move.y + ky;
    const mag = Math.hypot(mx, my);
    if (mag > 1) { /* normalize */ }

    // ジョイスティックの「上」がカメラ前方
    const camYaw = this.engine.cameraRig.yaw;
    // ジョイスティックの y は画面下方向が正
    const forward = -my; // 上方向が前進
    const right = mx;
    if (Math.abs(forward) + Math.abs(right) > 0.05) {
      // 回転をプレイヤーに反映
      const targetFacing = camYaw + Math.atan2(right, forward);
      // shortest-angle lerp
      let diff = targetFacing - this.player.facing;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.player.facing += diff * Math.min(1, dt * 12);
      this.player.move(forward, right, dt, this.run);
    } else {
      this.player.move(0, 0, dt, false);
    }
  }
}
