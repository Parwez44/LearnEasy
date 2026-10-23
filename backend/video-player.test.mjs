import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { createContext, runInContext } from 'node:vm';
import { COURSES } from './server.mjs';

const frontend = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'frontend');
const read = name => readFile(resolve(frontend, name), 'utf8');

test('every course has in-page video candidates and the player is loaded and mounted', async () => {
  const [source, index, app] = await Promise.all([read('public/video-player.js'), read('index.html'), read('src/App.js')]);
  const window = {};
  runInContext(source, createContext({ window, document: {}, location: { protocol: 'http:' }, setTimeout, clearTimeout, setInterval, clearInterval }));
  for (const course of COURSES) {
    const ids = window.LEARNEASY_LESSON_VIDEOS[course.title];
    assert.ok(ids?.length, `${course.title} has no video candidates`);
    for (const id of ids) assert.match(id, /^[\w-]{11}$/, `${course.title}: "${id}" is not a YouTube video ID`);
  }
  assert.equal(typeof window.mountLessonVideos, 'function');
  assert.match(index, /<script src="video-player\.js"><\/script>/);
  assert.match(app, /mountLessonVideos/);
});
