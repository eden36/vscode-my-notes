import * as assert from 'assert';
import * as path from 'path';
import {
  formatPastePath,
  formatPastePathSnippet,
  formatPastePaths,
  toPosixPath,
} from '../notes/notePastePath';

describe('notePastePath', () => {
  it('统一反斜杠为正斜杠', () => {
    assert.strictEqual(toPosixPath('a\\b\\c.md'), 'a/b/c.md');
  });

  it('相对当前编辑文件所在目录', () => {
    const editor = path.join('notes', 'dir', 'a.md');
    const target = path.join('notes', 'dir', 'sub', 'b.md');
    assert.strictEqual(formatPastePath(editor, target), 'sub/b.md');
  });

  it('上级目录使用 ..', () => {
    const editor = path.join('notes', 'dir', 'a.md');
    const target = path.join('notes', 'other', 'b.md');
    assert.strictEqual(formatPastePath(editor, target), '../other/b.md');
  });

  it('粘贴自身时使用 ./文件名', () => {
    const editor = path.join('notes', 'a.md');
    assert.strictEqual(formatPastePath(editor, editor), './a.md');
  });

  it('目标为当前编辑文件所在目录时返回 .', () => {
    const dir = path.join('notes', 'dir');
    const editor = path.join(dir, 'a.md');
    assert.strictEqual(formatPastePath(editor, dir), '.');
  });

  it('同目录其他文件不强制 ./ 前缀', () => {
    const editor = path.join('notes', 'a.md');
    const target = path.join('notes', 'b.md');
    assert.strictEqual(formatPastePath(editor, target), 'b.md');
  });

  it('无法相对化时回退绝对路径', function () {
    if (process.platform !== 'win32') {
      this.skip();
    }
    assert.strictEqual(formatPastePath('C:\\notes\\a.md', 'D:\\other\\b.md'), 'D:/other/b.md');
  });

  it('大小写不敏感平台上路径大小写不同仍识别自身', function () {
    if (process.platform !== 'win32' && process.platform !== 'darwin') {
      this.skip();
    }
    assert.strictEqual(formatPastePath('C:\\notes\\A.md', 'c:\\notes\\a.md'), './a.md');
  });

  it('生成反引号包裹的路径', () => {
    const editor = path.join('notes', 'dir', 'a.md');
    const target = path.join('notes', 'dir', 'sub', 'b.md');
    assert.strictEqual(formatPastePathSnippet(editor, target), '`sub/b.md`');
  });

  it('多选按换行拼接反引号路径', () => {
    const editor = path.join('notes', 'a.md');
    const targets = [path.join('notes', 'b.md'), path.join('notes', 'c.md')];
    assert.strictEqual(formatPastePaths(editor, targets), '`b.md`\n`c.md`');
  });
});
