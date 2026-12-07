import * as assert from 'assert';
import { formatCopyPaths, resolveCopyPathTargets } from '../notes/noteCopyPath';

describe('noteCopyPath', () => {
  it('优先使用多选参数并保持顺序', () => {
    assert.deepStrictEqual(
      resolveCopyPathTargets('a', ['b', 'c'], ['d']),
      ['b', 'c'],
    );
  });

  it('无多选参数时回退到树选中', () => {
    assert.deepStrictEqual(
      resolveCopyPathTargets('a', undefined, ['d', 'e']),
      ['d', 'e'],
    );
  });

  it('空多选数组时回退到树选中', () => {
    assert.deepStrictEqual(
      resolveCopyPathTargets('a', [], ['d']),
      ['d'],
    );
  });

  it('无选中时使用右键项', () => {
    assert.deepStrictEqual(
      resolveCopyPathTargets('a', undefined, []),
      ['a'],
    );
  });

  it('无任何目标时返回空列表', () => {
    assert.deepStrictEqual(
      resolveCopyPathTargets(undefined, undefined, []),
      [],
    );
  });

  it('多选路径按换行拼接', () => {
    assert.strictEqual(formatCopyPaths(['a', 'b']), 'a\nb');
  });
});
