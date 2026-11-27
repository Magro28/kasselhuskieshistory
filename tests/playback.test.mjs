import test from 'node:test';
import assert from 'node:assert/strict';
import { Playback } from '../src/playback.js';
import { scenes, chapters, people, sources, sceneForChapter } from '../src/data.js';

test('Autoplay pauses without losing its position; overlapping pauses are independent', () => {
  const p = new Playback([10, 20]); p.toggle(); p.tick(4);
  p.suspend('dialog'); p.suspend('hidden'); p.tick(20);
  assert.equal(p.elapsed, 4); p.resume('dialog'); p.tick(20); assert.equal(p.elapsed, 4);
  p.resume('hidden'); p.tick(6); assert.equal(p.index, 1); assert.equal(p.elapsed, 0);
});
test('Manual jump cancels stale scene time and speed applies to the new scene', () => {
  const events = []; const p = new Playback([10, 20, 30], i => events.push(i));
  p.toggle(); p.tick(9); p.go(2); p.tick(1); assert.equal(p.elapsed, 1);
  p.speed = 2; p.tick(2); assert.equal(p.elapsed, 5); assert.deepEqual(events, [2]);
  p.go(NaN); assert.equal(p.index, 2);
});
test('End of presentation stops; loop and replay return to the beginning', () => {
  const p = new Playback([1, 1]); p.toggle(); p.tick(1); p.tick(1);
  assert.equal(p.playing, false); assert.equal(p.progress, 1);
  p.toggle(); assert.equal(p.index, 0); assert.equal(p.playing, true);
  p.loop = true; p.tick(1); p.tick(1); assert.equal(p.index, 0); assert.equal(p.playing, true);
});
test('Historical scenes have real source references and complete chapter coverage', () => {
  for (const s of scenes) { assert.ok(s.title && s.text && s.detail.length > 0); assert.ok(s.duration > 0); for (const id of s.sources) assert.ok(sources[id], id); }
  chapters.forEach((_, i) => assert.ok(sceneForChapter(i) >= 0));
  for (const p of people) { assert.ok(scenes[p.scene]); assert.ok(sources[p.source]); }
});
