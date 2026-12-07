import * as vscode from 'vscode';
import { CONFIG_SECTION } from './config';
import { initLog, log } from './log';
import { NoteClipboard } from './notes/noteClipboard';
import { registerNoteCommands } from './notes/noteCommands';
import { registerNoteCopyPaste } from './notes/noteCopyPaste';
import type { NoteSearchPicker } from './notes/noteSearchPicker';
import { NotesDragDropController } from './notes/notesDragDrop';
import type { NoteItem } from './notes/noteItem';
import { NotesTreeProvider } from './notes/notesTreeProvider';
import { registerNoteSelection } from './notes/notesSelection';
import { SettingsPanel } from './settings/settingsPanel';
import { registerSyncCommands } from './sync/syncCommands';
import { SyncManager } from './sync/syncManager';
import { SyncPresentation } from './sync/syncPresentation';

let activeManager: SyncManager | undefined;
let activeSearch: NoteSearchPicker | undefined;

export function activate(context: vscode.ExtensionContext): void {
  initLog(context);

  const treeProvider = new NotesTreeProvider();
  context.subscriptions.push(treeProvider);

  const syncManager = new SyncManager(context);
  activeManager = syncManager;
  context.subscriptions.push(syncManager);

  const treeRef: { current?: vscode.TreeView<NoteItem> } = {};
  const dragDrop = new NotesDragDropController(treeProvider, () => treeRef.current!, syncManager);
  const treeView = vscode.window.createTreeView('syncnotes.notesView', {
    treeDataProvider: treeProvider,
    showCollapseAll: true,
    canSelectMany: true,
    dragAndDropController: dragDrop,
  });
  treeRef.current = treeView;
  context.subscriptions.push(treeView);
  registerNoteSelection(context, treeProvider, treeView);

  const presentation = new SyncPresentation(syncManager);
  context.subscriptions.push(presentation, syncManager.onDidChangeState(event => {
    if (event.result) { treeProvider.refresh(); }
  }));

  activeSearch = registerNoteCommands(context, treeProvider, treeView);
  registerNoteCopyPaste(context, treeProvider, treeView, dragDrop, new NoteClipboard());
  registerSyncCommands(context, syncManager);

  context.subscriptions.push(
    vscode.workspace.onDidChangeConfiguration(async (event) => {
      if (!event.affectsConfiguration(CONFIG_SECTION)) {
        return;
      }
      await treeProvider.reconfigure();
      await syncManager.reconfigure();
      presentation.reconfigure();
      SettingsPanel.refreshIfOpen();
    }),
  );
  if (context.secrets.onDidChange) {
    context.subscriptions.push(context.secrets.onDidChange(() => SettingsPanel.refreshIfOpen()));
  }

  syncManager.scheduleStartupSync();
  log.info('SyncNotes 已启动');
}

export async function deactivate(): Promise<void> {
  await activeSearch?.shutdown();
  activeSearch = undefined;
  await activeManager?.dispose();
  activeManager = undefined;
}
