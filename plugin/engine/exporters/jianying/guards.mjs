// 剪映导出前的两道保护：剪映开着时先让它退出，退不掉就不导（它退出时会把内存里的旧草稿写回去），
// 同名草稿已存在时换一个新名字（不覆盖用户在剪映里的改动）。
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

// macOS 剪映专业版的进程名（/Applications/VideoFusion-macOS.app）
const MAC_PROCESS = 'VideoFusion-macOS';
const MAX_VERSION = 99;

/** macOS 检查默认剪映；已有进程名覆盖也可在 Linux 用真实 pgrep 验证，Linux 不猜默认桌面进程。 */
export function jianyingProcesses() {
  if (process.platform !== 'darwin' && !(process.platform === 'linux' && process.env.WKA_JIANYING_PROCESS)) return [];
  const name = process.env.WKA_JIANYING_PROCESS || MAC_PROCESS;
  const result = spawnSync('pgrep', ['-x', name], { encoding: 'utf8' });
  return result.status === 0 ? result.stdout.split('\n').filter(Boolean).map(Number) : [];
}

export function jianyingRunning() {
  return jianyingProcesses().length > 0;
}

// macOS 剪映专业版的应用标识
const MAC_BUNDLE = 'com.lemon.lvpro';
const pause = ms => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);

/**
 * 让正在运行的剪映退出，等主进程结束。先发系统的正常退出请求；剪映 11.x 不响应它，2 秒后改发 SIGTERM。不发 SIGKILL。
 * SIGTERM 不走剪映的正常退出流程，最后几秒的编辑可能没存上。
 * 只在 macOS 的默认剪映上生效；WKA_JIANYING_AUTO_QUIT=0 或覆盖了进程名时不动它。
 * @returns {boolean} 剪映已经退出
 */
export function quitJianying({ run = spawnSync, processes = jianyingProcesses, kill = (pid) => process.kill(pid, 'SIGTERM'), sleep = pause, timeoutMs = 20000 } = {}) {
  if (process.platform !== 'darwin' || process.env.WKA_JIANYING_PROCESS || process.env.WKA_JIANYING_AUTO_QUIT === '0') return false;
  const gone = (ms) => {
    for (let waited = 0; waited <= ms; waited += 500) {
      if (!processes().length) return true;
      sleep(500);
    }
    return false;
  };
  run('osascript', ['-e', `tell application id "${MAC_BUNDLE}" to quit`], { stdio: 'ignore', timeout: 5000 });
  if (gone(2000)) return true;
  for (const pid of processes()) {
    try { kill(pid); } catch { /* 进程已经结束 */ }
  }
  return gone(timeoutMs);
}

export function reopenJianying({ run = spawnSync } = {}) {
  run('open', ['-b', MAC_BUNDLE], { stdio: 'ignore' });
}

/** 草稿根目录里第一个没被占用的名字：<name>、<name>_v2、<name>_v3…… */
export function freeDraftName(root, name) {
  if (!fs.existsSync(path.join(root, name))) return name;
  for (let v = 2; v <= MAX_VERSION; v++) {
    const candidate = `${name}_v${v}`;
    if (!fs.existsSync(path.join(root, candidate))) return candidate;
  }
  throw new Error(`剪映草稿目录里已经有 ${MAX_VERSION} 份《${name}》（原名加 _v2 到 _v${MAX_VERSION}），请先在剪映里清理旧草稿`);
}
