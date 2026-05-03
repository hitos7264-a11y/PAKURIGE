// ============================================
// ONE COAST - HUD (Stats, Minimap, Time)
// ============================================
export class HUD {
  constructor(game) {
    this.game = game;
    this._minimapCtx = null;
  }

  init() {
    const canvas = document.getElementById('minimap');
    this._minimapCtx = canvas.getContext('2d');
    document.getElementById('fps-panel').style.display = this.game.settings.showFPS ? 'block' : 'none';
  }

  update(dt) {
    // ステータスバー
    const player = this.game.player;
    document.getElementById('hp-fill').style.width = player.hp + '%';
    document.getElementById('st-fill').style.width = player.stamina + '%';

    // 時刻
    const t = this.game.world.timeOfDay;
    const h = Math.floor(t);
    const m = Math.floor((t - h) * 60);
    document.getElementById('game-time').textContent =
      `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;

    // 天気アイコン (時間帯で変化)
    const wIcon = document.getElementById('weather-icon');
    if (t < 6 || t > 19) wIcon.innerHTML = '<i class="fas fa-moon" style="color:#a8c0e0"></i>';
    else if (t < 8 || t > 17) wIcon.innerHTML = '<i class="fas fa-cloud-sun" style="color:#ffb27a"></i>';
    else wIcon.innerHTML = '<i class="fas fa-sun" style="color:#ffd966"></i>';

    // ミニマップ
    this._drawMinimap();
  }

  _drawMinimap() {
    const ctx = this._minimapCtx;
    const W = 160, H = 160;
    ctx.clearRect(0, 0, W, H);

    // 背景
    const grad = ctx.createRadialGradient(W/2, H/2, 10, W/2, H/2, W/2);
    grad.addColorStop(0, 'rgba(20,30,50,0.9)');
    grad.addColorStop(1, 'rgba(8,16,32,0.95)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // スケール
    const range = 300; // ±300m
    const player = this.game.player;
    const px = player.position.x;
    const pz = player.position.z;

    // 海
    ctx.fillStyle = 'rgba(60,140,200,0.45)';
    const seaTop = ((-50) - pz + range) / (range * 2) * H;
    if (seaTop < H) ctx.fillRect(0, seaTop, W, H - seaTop);

    // 街の通り
    ctx.fillStyle = 'rgba(180,180,180,0.4)';
    const roadY = ((-70) - pz + range) / (range * 2) * H;
    if (roadY > 0 && roadY < H) ctx.fillRect(0, roadY - 1, W, 3);

    // NPC
    const npcs = this.game.npcs.npcs;
    ctx.fillStyle = '#ffce4d';
    for (const n of npcs) {
      const mx = (n.position.x - px + range) / (range * 2) * W;
      const my = (n.position.z - pz + range) / (range * 2) * H;
      if (mx < 0 || mx > W || my < 0 || my > H) continue;
      ctx.beginPath();
      ctx.arc(mx, my, 2, 0, Math.PI * 2);
      ctx.fill();
    }

    // プレイヤー (中心、向きで三角形)
    ctx.save();
    ctx.translate(W/2, H/2);
    ctx.rotate(-player.facing);
    ctx.fillStyle = '#ff8a4d';
    ctx.beginPath();
    ctx.moveTo(0, -7);
    ctx.lineTo(5, 5);
    ctx.lineTo(-5, 5);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();

    // 北マーク
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 9px Orbitron';
    ctx.textAlign = 'center';
    ctx.fillText('N', W/2, 12);
  }
}
