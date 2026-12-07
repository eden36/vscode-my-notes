// F5 / 编译前确保依赖已安装：缺 node_modules 或关键包时自动 npm install，已就绪则跳过。
import { existsSync } from 'fs';
import { spawnSync } from 'child_process';
import * as path from 'path';
import { fileURLToPath } from 'url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/** 用于判断依赖是否大致可用；缺任一则触发安装。 */
const REQUIRED_PACKAGES = ['esbuild', 'typescript', 'mocha'];

function depsReady() {
  return REQUIRED_PACKAGES.every((name) =>
    existsSync(path.join(repoRoot, 'node_modules', name))
  );
}

if (depsReady()) {
  console.log('依赖已就绪，跳过 npm install');
  process.exit(0);
}

console.log('依赖未安装或不完整，正在执行 npm install…');
const npmCmd = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const result = spawnSync(npmCmd, ['install'], {
  cwd: repoRoot,
  stdio: 'inherit',
});

if (result.error) {
  console.error(`npm install 启动失败：${result.error.message}`);
  process.exit(1);
}

const code = result.status ?? 1;
if (code !== 0) {
  console.error(`npm install 失败，退出码 ${code}`);
  process.exit(code);
}

if (!depsReady()) {
  console.error('npm install 已结束，但关键依赖仍缺失，请检查 package.json / 网络');
  process.exit(1);
}

console.log('依赖安装完成');
