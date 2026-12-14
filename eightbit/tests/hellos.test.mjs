import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { hellos, helloLine } from '../hellos.js';
import { neighbors, helloWords } from '../neighbors.js';
import { activities, timeline } from '../week.js';
import { stalls } from '../market.js';
import { stickers } from '../stickers.js';

test('every neighbor has things of their own to say, and nobody says what someone else says', () => {
  assert.deepEqual(Object.keys(hellos).sort(), neighbors.map(person => person.id).sort(), 'one entry for each neighbor, and nobody else');
  const said = new Map();
  for (const person of neighbors) {
    const { lines } = hellos[person.id];
    assert.ok(lines.length >= 3, `${person.id} has at least three things to say`);
    for (const line of lines) {
      assert.ok(line.length > 3 && line.length <= 110, `${person.id}: "${line}" fits the card`);
      assert.match(line, /[.!?]$/, `${person.id}: "${line}" ends like a sentence`);
      assert.doesNotMatch(line, /['"<>]/, `${person.id}: "${line}" uses curly apostrophes and no markup`);
      assert.ok(!said.has(line), `${person.id} and ${said.get(line)} say the same thing`);
      said.set(line, person.id);
    }
  }
});

test('a hello is never the same twice running', () => {
  for (const person of neighbors) {
    const { lines } = hellos[person.id];
    assert.equal(helloLine(person.id, 0), lines[0], 'the first hello is their first line');
    for (let turn = 0; turn < lines.length * 2; turn++) {
      assert.equal(helloLine(person.id, turn), lines[turn % lines.length]);
      assert.notEqual(helloLine(person.id, turn), helloLine(person.id, turn + 1), `${person.id} says something else next time`);
    }
    // everything they have to say comes round before anything repeats
    assert.equal(new Set(lines.map((_, turn) => helloLine(person.id, turn))).size, lines.length);
  }
  assert.equal(helloLine('nobody', 0), null);
  assert.equal(helloLine('walt', 0), null, 'Walt has his own conversation at the bench');
  assert.equal(helloWords('hazel', 0, [], 0).says, hellos.hazel.lines[0]);
  assert.equal(helloWords('hazel', 0, ['hazel'], 4).says, hellos.hazel.lines[1]);
  // the page keeps count of the hellos and shows what they say
  const page = readFileSync(new URL('../portfolio.js', import.meta.url), 'utf8');
  assert.match(page, /hellosSaid\.get\(id\) \?\? \(first \? 0 : 1\)/);
  assert.match(page, /hellosSaid\.set\(id, turn \+ 1\)/);
  assert.match(page, /words\.says/);
});

test('each neighbor is pictured at something from their own week', () => {
  for (const person of neighbors) {
    const { at, going } = hellos[person.id], a = activities[at];
    assert.ok(a, `${person.id}: ${at} is a real activity`);
    assert.ok(timeline(person.id, 0).some(step => step.act === at), `${person.id} really does ${at} in their week`);
    // something done on the move needs a way to be headed, and something done inside has to be on the move
    if (a.move) assert.ok(going === 'left' || going === 'right', `${person.id} is headed somewhere`);
    if (a.inside) assert.ok(a.move && going, `${person.id} can be seen doing it`);
    if (at === 'vend') assert.ok(stalls.some(stall => stall.who === person.id), `${person.id} has a stall to stand behind`);
    assert.ok(stickers.some(sticker => sticker.person === person.id), `${person.id} has a sticker`);
  }
  // no two neighbors doing the same thing are headed the same way, bikes aside
  const same = neighbors.filter(a => neighbors.some(b => a !== b && hellos[a.id].at === hellos[b.id].at && (hellos[a.id].going || '') === (hellos[b.id].going || '') && hellos[a.id].at !== 'vend'));
  assert.deepEqual(same.map(person => person.id).sort(), ['rob', 'steve'], 'only the two bikes heading right share a pose, in their own paint and one with a helmet');
});
