import { isInside } from '../sync/syncPath';
import { resolveCopyPathTargets } from './noteCopyPath';
import { dedupeSelection } from './noteDragHelpers';

/** 解析树内「复制」目标：路径解析后限制在笔记根内并去重父子。 */
export function resolveCopySources(
  rootPath: string,
  clickedPath: string | undefined,
  selectedPaths: readonly string[] | undefined,
  treeSelectionPaths: readonly string[],
): string[] {
  const candidates = resolveCopyPathTargets(clickedPath, selectedPaths, treeSelectionPaths)
    .filter((candidate) => isInside(rootPath, candidate));
  return dedupeSelection(candidates);
}

/**
 * 解析粘贴落点对应的树节点：右键项优先，否则用当前单选/多选首项；
 * 无选中则 undefined（落到根目录）。
 */
export function resolvePasteAnchor<T>(
  clicked: T | undefined,
  treeSelection: readonly T[],
): T | undefined {
  if (clicked !== undefined) {
    return clicked;
  }
  return treeSelection[0];
}
