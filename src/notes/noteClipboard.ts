import * as vscode from 'vscode';

const CONTEXT_HAS_ITEMS = 'syncnotes.clipboardHasItems';

/** 扩展进程内笔记树复制粘贴清单，不写入系统文本剪贴板。 */
export class NoteClipboard implements vscode.Disposable {
  private uris: vscode.Uri[] = [];

  constructor() {
    void vscode.commands.executeCommand('setContext', CONTEXT_HAS_ITEMS, false);
  }

  get hasItems(): boolean {
    return this.uris.length > 0;
  }

  getItems(): readonly vscode.Uri[] {
    return this.uris;
  }

  setItems(uris: readonly vscode.Uri[]): void {
    this.uris = uris.map((uri) => uri);
    void vscode.commands.executeCommand('setContext', CONTEXT_HAS_ITEMS, this.uris.length > 0);
  }

  dispose(): void {
    this.uris = [];
    void vscode.commands.executeCommand('setContext', CONTEXT_HAS_ITEMS, false);
  }
}
