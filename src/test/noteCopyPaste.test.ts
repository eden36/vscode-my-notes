import * as assert from 'assert';
import * as path from 'path';
import { resolveCopySources, resolvePasteAnchor } from '../notes/noteCopyPasteTargets';

const root = path.normalize('/notes');
const folder = path.join(root, 'a');
const nested = path.join(folder, 'b.md');
const sibling = path.join(root, 'c.md');
const outside = path.normalize('/other/x.md');

describe('resolveCopySources', () => {
  it('限制在笔记根内并去掉子孙', () => {
    assert.deepStrictEqual(
      resolveCopySources(root, undefined, [folder, nested, sibling, outside], []).sort(),
      [folder, sibling].sort(),
    );
  });

  it('无多选参数时回退到树选中', () => {
    assert.deepStrictEqual(
      resolveCopySources(root, sibling, undefined, [nested]),
      [nested],
    );
  });

  it('仅右键项且在根外时返回空', () => {
    assert.deepStrictEqual(
      resolveCopySources(root, outside, undefined, []),
      [],
    );
  });
});

describe('resolvePasteAnchor', () => {
  it('优先使用右键项', () => {
    assert.strictEqual(resolvePasteAnchor('clicked', ['sel']), 'clicked');
  });

  it('无右键项时使用树选中首项', () => {
    assert.strictEqual(resolvePasteAnchor(undefined, ['a', 'b']), 'a');
  });

  it('无选中时返回 undefined', () => {
    assert.strictEqual(resolvePasteAnchor(undefined, []), undefined);
  });
});
