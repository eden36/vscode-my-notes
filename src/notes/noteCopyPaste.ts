import * as path from 'path';
import * as vscode from 'vscode';
import { log } from '../log';
import { isInside } from '../sync/syncPath';
import { NoteClipboard } from './noteClipboard';
import { resolveCopySources, resolvePasteAnchor } from './noteCopyPasteTargets';
import { resolveDropDirectory } from './noteDragHelpers';
import { exists } from './noteFs';
import { NoteItem } from './noteItem';
import { formatPastePaths } from './notePastePath';
import type { NotesDragDropController } from './notesDragDrop';
import type { NotesTreeProvider } from './notesTreeProvider';

export function registerNoteCopyPaste(
  context: vscode.ExtensionContext,
  provider: NotesTreeProvider,
  treeView: vscode.TreeView<NoteItem>,
  dragDrop: NotesDragDropController,
  clipboard: NoteClipboard,
): void {
  context.subscriptions.push(
    clipboard,

    vscode.commands.registerCommand(
      'syncnotes.copy',
      async (item?: NoteItem, selectedItems?: NoteItem[]) => {
        const root = provider.rootUri;
        if (!root) {
          return;
        }
        const paths = resolveCopySources(
          root.fsPath,
          item?.uri.fsPath,
          selectedItems?.map((selected) => selected.uri.fsPath),
          treeView.selection.map((selected) => selected.uri.fsPath),
        );
        if (paths.length === 0) {
          return;
        }
        clipboard.setItems(paths.map((fsPath) => vscode.Uri.file(fsPath)));
        await clipboard.captureSystemClipboardSnapshot();
      },
    ),

    vscode.commands.registerCommand(
      'syncnotes.paste',
      async (item?: NoteItem) => {
        if (!clipboard.hasItems) {
          return;
        }
        const root = provider.rootUri;
        if (!root) {
          void vscode.window.showWarningMessage('尚未设置笔记目录。');
          return;
        }

        const anchor = resolvePasteAnchor(item, treeView.selection);
        const destDirPath = resolveDropDirectory(
          root.fsPath,
          anchor?.uri.fsPath,
          anchor?.kind,
        );
        if (!destDirPath) {
          void vscode.window.showWarningMessage('无法粘贴到该位置。');
          return;
        }
        const destDir = vscode.Uri.file(destDirPath);

        const sources: { uri: vscode.Uri; name: string }[] = [];
        let missingDeleted = 0;
        for (const uri of clipboard.getItems()) {
          if (!(await exists(uri))) {
            missingDeleted += 1;
            log.warn(`粘贴跳过已删除项：${uri.fsPath}`);
            continue;
          }
          if (!isInside(root.fsPath, uri.fsPath)) {
            log.warn(`粘贴跳过笔记根外项：${uri.fsPath}`);
            continue;
          }
          sources.push({ uri, name: path.basename(uri.fsPath) });
        }
        // 剔除失效项，避免后续粘贴再次静默跳过
        clipboard.setItems(sources.map((source) => source.uri));
        if (sources.length === 0) {
          void vscode.window.showWarningMessage('剪贴板中的笔记已不存在或无效。');
          return;
        }

        await dragDrop.copyInto(sources, destDir, {
          progressTitle: '正在复制到笔记目录',
          successLabel: '已复制',
          cancelLabel: '复制已取消',
          samePathPolicy: 'rename',
          revealAll: true,
        });
        if (missingDeleted > 0) {
          void vscode.window.showWarningMessage(`${missingDeleted} 项源已删除，未复制`);
        }
      },
    ),

    vscode.commands.registerCommand('syncnotes.pasteInEditor', async () => {
      await pastePathsOrNative(clipboard, provider);
    }),
  );
}

/** 笔记编辑器内：扩展剪贴板且系统文本未变则插相对路径，否则原生粘贴。 */
async function pastePathsOrNative(
  clipboard: NoteClipboard,
  provider: NotesTreeProvider,
): Promise<void> {
  const nativePaste = () => vscode.commands.executeCommand('editor.action.clipboardPasteAction');

  if (!(await clipboard.shouldPastePaths())) {
    await nativePaste();
    return;
  }

  const editor = vscode.window.activeTextEditor;
  if (!editor || editor.document.uri.scheme !== 'file') {
    await nativePaste();
    return;
  }

  const root = provider.rootUri;
  const editorPath = editor.document.uri.fsPath;
  if (!root || !isInside(root.fsPath, editorPath)) {
    await nativePaste();
    return;
  }

  const targets: string[] = [];
  for (const uri of clipboard.getItems()) {
    if (!(await exists(uri))) {
      log.warn(`粘贴路径跳过已删除项：${uri.fsPath}`);
      continue;
    }
    if (!isInside(root.fsPath, uri.fsPath)) {
      log.warn(`粘贴路径跳过笔记根外项：${uri.fsPath}`);
      continue;
    }
    targets.push(uri.fsPath);
  }

  if (targets.length === 0) {
    void vscode.window.showWarningMessage('剪贴板中的笔记已不存在或无效。');
    return;
  }

  const text = formatPastePaths(editorPath, targets);
  const ok = await editor.edit((editBuilder) => {
    for (const selection of editor.selections) {
      editBuilder.replace(selection, text);
    }
  });
  if (!ok) {
    await nativePaste();
  }
}
