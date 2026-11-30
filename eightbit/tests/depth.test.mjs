import test from 'node:test';
import assert from 'node:assert/strict';
import { fadeBehind } from '../depth.js';
import { townProps } from '../proof/town.js';

test('every tree someone can walk behind fades for them, and only then', () => {
  const trees = townProps.filter(prop => prop.kind === 'tree');
  assert.ok(trees.length > 20);
  for (const tree of trees) {
    const [x, y, w, h] = tree.box, cx = x + w / 2, behind = Math.min(tree.base - 6, y + h);
    assert.equal(fadeBehind(tree, [{ x: cx, y: behind }]), .28, tree.id);
    assert.equal(fadeBehind(tree, [{ x: cx + w + 60, y: behind }]), 1, tree.id);
    assert.equal(fadeBehind(tree, [{ x: cx, y: tree.base + 10 }]), 1, tree.id);
    assert.equal(fadeBehind(tree, [{ x: cx, y: behind, hidden: 1 }]), 1, tree.id);
  }
});
