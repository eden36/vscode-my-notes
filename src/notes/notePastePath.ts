import * as path from 'path';

const FS_CASE_INSENSITIVE = process.platform === 'win32' || process.platform === 'darwin';

/** 统一为正斜杠，便于写入 Markdown。 */
export function toPosixPath(fsPath: string): string {
  return fsPath.replace(/\\/g, '/');
}

function sameFsPath(a: string, b: string): boolean {
  return FS_CASE_INSENSITIVE ? a.toLowerCase() === b.toLowerCase() : a === b;
}

/**
 * 生成编辑器粘贴用的路径：相对当前编辑文件所在目录；
 * 粘贴自身为 `./basename`；同目录目标为 `.`；无法相对化时回退绝对路径。
 */
export function formatPastePath(editorFsPath: string, targetFsPath: string): string {
  const editor = path.normalize(editorFsPath);
  const target = path.normalize(targetFsPath);
  if (sameFsPath(editor, target)) {
    return `./${toPosixPath(path.basename(target))}`;
  }
  const relative = path.relative(path.dirname(editor), target);
  if (relative === '') {
    return '.';
  }
  if (path.isAbsolute(relative)) {
    return toPosixPath(target);
  }
  return toPosixPath(relative);
}

/** 用行内代码包裹路径，便于原文阅读与给 AI 识别。 */
export function formatPastePathSnippet(editorFsPath: string, targetFsPath: string): string {
  return `\`${formatPastePath(editorFsPath, targetFsPath)}\``;
}

/** 多选时每行一条反引号路径。 */
export function formatPastePaths(editorFsPath: string, targetFsPaths: readonly string[]): string {
  return targetFsPaths.map((target) => formatPastePathSnippet(editorFsPath, target)).join('\n');
}
