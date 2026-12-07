/** 解析右键「复制文件地址」的目标：优先多选参数，其次树选中，最后右键项。 */
export function resolveCopyPathTargets(
  clickedPath: string | undefined,
  selectedPaths: readonly string[] | undefined,
  treeSelectionPaths: readonly string[],
): string[] {
  if (selectedPaths && selectedPaths.length > 0) {
    return [...selectedPaths];
  }
  if (treeSelectionPaths.length > 0) {
    return [...treeSelectionPaths];
  }
  return clickedPath ? [clickedPath] : [];
}

/** 多选时每行一条绝对路径。 */
export function formatCopyPaths(paths: readonly string[]): string {
  return paths.join('\n');
}
