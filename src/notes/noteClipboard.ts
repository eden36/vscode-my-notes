import * as vscode from 'vscode';

const CONTEXT_HAS_ITEMS = 'syncnotes.clipboardHasItems';

/** 扩展进程内笔记树复制粘贴清单，不写入系统文本剪贴板。 */
export class NoteClipboard implements vscode.Disposable {
  private uris: vscode.Uri[] = [];
  /** 树复制时的系统剪贴板文本快照；用于编辑器粘贴时判断之后是否又复制过文字。 */
  private systemTextSnapshot: string | undefined;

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
    if (this.uris.length === 0) {
      this.systemTextSnapshot = undefined;
    }
  }

  /** 树复制后调用：记住当时的系统剪贴板文本。 */
  async captureSystemClipboardSnapshot(): Promise<void> {
    try {
      this.systemTextSnapshot = await vscode.env.clipboard.readText();
    } catch {
      this.systemTextSnapshot = undefined;
    }
  }

  /**
   * 扩展剪贴板有项，且系统剪贴板文本相对树复制时的快照未变时，
   * 编辑器 Ctrl+V 应插入相对路径而非原生粘贴。
   */
  async shouldPastePaths(): Promise<boolean> {
    if (!this.hasItems || this.systemTextSnapshot === undefined) {
      return false;
    }
    try {
      const current = await vscode.env.clipboard.readText();
      return current === this.systemTextSnapshot;
    } catch {
      return false;
    }
  }

  dispose(): void {
    this.uris = [];
    this.systemTextSnapshot = undefined;
    void vscode.commands.executeCommand('setContext', CONTEXT_HAS_ITEMS, false);
  }
}
