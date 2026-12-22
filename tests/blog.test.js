const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { parseFeed } = require('../api/blog.js');

const xml = fs.readFileSync(path.join(__dirname, 'fixtures', 'blog.xml'), 'utf8');
const [newest, older] = parseFeed(xml);

test('puts the newest post first and names posts from their address', () => {
  assert.equal(newest.id, 'welcome');
  assert.equal(older.id, 'older');
  assert.equal(newest.published, '2026-12-22T15:51:16.000Z');
  assert.equal(newest.link, 'https://example.blogspot.com/2026/12/welcome.html');
});

test('keeps the full post and makes a plain text preview', () => {
  assert.ok(newest.html.includes("<p>I'm home.</p>"));
  assert.equal(newest.excerpt, "Hold my beer? I'm home.");
  assert.equal(older.excerpt, 'No pictures & one <tag>.');
});

test('uses a sharper copy of the first picture, or none', () => {
  assert.equal(newest.image, 'https://blogger.googleusercontent.com/img/b/x/s640/pic.jpg');
  assert.equal(older.image, '');
});

test('copes with an empty blog', () => {
  assert.deepEqual(parseFeed('<rss><channel></channel></rss>'), []);
});
