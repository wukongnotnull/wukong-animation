// 一次进程只选择一套经锁文件和安装凭据核对的依赖，不逐包回退凑环境。
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { HOME, ENGINE_ROOT } from './paths.mjs';
import { dependencyManifest, dependencyDirectory, verifyInstallation } from './dependency-manifest.mjs';

let selected;
export function dependencyInfo() {
  if (!selected) {
    const input = dependencyManifest(ENGINE_ROOT), managed = dependencyDirectory(HOME, input);
    const root = fs.existsSync(managed) ? managed : ENGINE_ROOT;
    verifyInstallation(root, input);
    selected = { root, source: root === managed ? 'managed' : 'development', identity: input.identity };
  }
  return { ...selected };
}

function locate(name) {
  const { root } = dependencyInfo(), req = createRequire(path.join(root, 'package.json'));
  if (!/^(?:@[\w.-]+\/)?[\w.-]+$/.test(name) || name === '.' || name === '..') throw new Error(`依赖名称超出包目录范围：${name}`);
  const entry = fs.realpathSync(req.resolve(name));
  const modules = fs.realpathSync(path.join(root, 'node_modules'));
  const base = path.join(root, 'node_modules', name);
  if (!entry.startsWith(modules + path.sep) || !fs.existsSync(base)) throw new Error(`${name} 的来源不在选定依赖目录 ${modules} 内`);
  const realBase = fs.realpathSync(base);
  if (!realBase.startsWith(modules + path.sep) || !entry.startsWith(realBase + path.sep)) throw new Error(`${name} 的来源超出包目录范围`);
  return { req, entry, base: realBase };
}

export function requireDep(name) {
  const { req, entry } = locate(name);
  return req(entry);
}
export function resolveDep(name) { return locate(name).base; }
export function hasDep(name) {
  try { requireDep(name); return true; } catch { return false; }
}

/**
 * 工具包 kit.json 里 libs 声明的浏览器库。包里声明了 UMD 构建（package.json 的 unpkg 字段）就按普通脚本加载、
 * 挂到同名全局变量上；否则取 ES module 入口（module 字段）。由浏览器管线注入页面，统一挂到 window.wkLib[名称]。
 */
export function browserLib(name) {
  const base = resolveDep(name), pkg = JSON.parse(fs.readFileSync(path.join(base, 'package.json'), 'utf8'));
  const umd = typeof pkg.unpkg === 'string' && /\.js$/.test(pkg.unpkg) && !/\.module\./.test(pkg.unpkg) ? pkg.unpkg : null;
  const rel = umd || pkg.module;
  if (typeof rel !== 'string') throw new Error(`${name} 没有提供浏览器可用的入口`);
  const file = fs.realpathSync(path.join(base, rel));
  if (!file.startsWith(base + path.sep)) throw new Error(`${name} 的浏览器入口超出包目录范围`);
  return { name, version: pkg.version, file, kind: umd ? 'umd' : 'module', manifest: path.join(base, 'package.json') };
}
export const kitLibs = (kits) => [...new Set(kits.flatMap((k) => k.libs || []))].map(browserLib);
