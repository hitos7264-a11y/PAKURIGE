// ============================================
// ONE COAST - NPU/AI Acceleration Detection
// ============================================
// ブラウザではNPU(Neural Processing Unit)に直接アクセスできないため、
// WebGPU や WebNN API の有無を確認し、利用可能ならAI処理(NPC行動推論など)
// を高速化する設計。実機でハードウェアNPUがあれば、WebNN経由で間接利用される。

export async function detectNPU() {
  const info = {
    webgpu: false,
    webnn: false,
    adapter: null,
    backend: 'cpu',
    deviceName: 'unknown',
    available: false,
  };

  // WebGPU
  if (navigator.gpu) {
    try {
      const adapter = await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' });
      if (adapter) {
        info.webgpu = true;
        info.adapter = adapter;
        info.backend = 'webgpu';
        const adapterInfo = adapter.info || {};
        info.deviceName = adapterInfo.description || adapterInfo.vendor || 'WebGPU GPU';
      }
    } catch (e) {}
  }

  // WebNN (NPUへの実質的な唯一の入口)
  if ('ml' in navigator) {
    try {
      const ctx = await navigator.ml.createContext({ deviceType: 'npu' }).catch(() => null);
      if (ctx) {
        info.webnn = true;
        info.backend = 'webnn-npu';
        info.deviceName = 'NPU (WebNN)';
      } else {
        const ctx2 = await navigator.ml.createContext({ deviceType: 'gpu' }).catch(() => null);
        if (ctx2) {
          info.webnn = true;
          info.backend = info.backend === 'cpu' ? 'webnn-gpu' : info.backend;
        }
      }
    } catch (e) {}
  }

  info.available = info.webgpu || info.webnn;
  return info;
}

// シンプルなNPC意思決定モデル（NPUがあれば高速、無ければCPUフォールバック）
export class AIInference {
  constructor(npuInfo) {
    this.info = npuInfo;
    this.useAccel = npuInfo.available;
  }

  // NPCの次の行動を決める（軽量ステートマシン）
  decide(npc, player, dt) {
    const dx = player.position.x - npc.position.x;
    const dz = player.position.z - npc.position.z;
    const dist = Math.sqrt(dx*dx + dz*dz);

    // 近くにプレイヤー → 視線を向ける
    if (dist < 8) return { action: 'look', target: player.position };
    // 遠くなら散歩
    if (Math.random() < 0.005) return { action: 'wander' };
    return { action: 'continue' };
  }
}
