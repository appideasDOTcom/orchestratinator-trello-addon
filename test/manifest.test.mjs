// The add-on has no code. What can be held here is its manifest, against the
// names in trello-names.json. Each row after the first breaks a copy of the
// manifest in one way, so the check is seen to fail and not only to pass.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const shipped = path.join(here, '..', 'addon');
const namesFile = path.join(here, 'trello-names.json');
const manifest = () => JSON.parse(readFileSync(path.join(shipped, 'addon.json'), 'utf8'));
const names = JSON.parse(readFileSync(namesFile, 'utf8')).tools;
const copy = mkdtempSync(path.join(tmpdir(), 'trello-manifest-'));
after(() => rmSync(copy, { recursive: true, force: true }));

const check = (folder) => {
  const { status, stdout, stderr } = spawnSync(process.execPath, [path.join(here, 'check-names.mjs'), folder, namesFile], { encoding: 'utf8' });
  return { status, said: stdout + stderr };
};

// Changes a copy of the shipped manifest and gives what the check says of it.
const broken = (change) => {
  const changed = manifest();
  change(changed.server);
  assert.notDeepEqual(changed, manifest(), 'the change changed nothing');
  writeFileSync(path.join(copy, 'addon.json'), JSON.stringify(changed));
  return check(copy);
};
const conditional = (server, tool) => server.everyday.find((entry) => entry.tool === tool);
const everydayNames = (server) => server.everyday.map((entry) => (typeof entry === 'string' ? entry : entry.tool));

test('the manifest names only tools Trello has, and asks where it was decided to', () => {
  const { status, said } = check(shipped);
  assert.equal(status, 0, said);
  assert.match(said, new RegExp(`^${manifest().server.tools.length} tools\\. Nothing wrong\\.$`, 'm'));
});

test('a tool that is not in the list fails the check', () => {
  const { status, said } = broken((server) => { server.tools[2] = 'trelloReadBord'; server.everyday[2] = 'trelloReadBord'; });
  assert.equal(status, 1);
  assert.match(said, /WRONG {2}trelloReadBord is not in the list/);
});

test('a tool that runs without asking and is not offered fails the check', () => {
  const { status, said } = broken((server) => { server.everyday.push('trelloWriteInbox'); });
  assert.equal(status, 1);
  assert.match(said, /trelloWriteInbox runs without asking and is not in server\.tools/);
});

test('a misspelt argument in unless fails the check', () => {
  const { status, said } = broken((server) => { conditional(server, 'trelloWriteCard').unless[0] = 'commentID'; });
  assert.equal(status, 1);
  assert.match(said, /trelloWriteCard takes no argument "commentID"/);
});

for (const argument of conditional(manifest().server, 'trelloWriteCard')?.unless ?? []) {
  test(`trelloWriteCard without ${argument} in unless fails the check`, () => {
    const { status, said } = broken((server) => {
      const entry = conditional(server, 'trelloWriteCard');
      entry.unless = entry.unless.filter((name) => name !== argument);
    });
    assert.equal(status, 1);
    assert.ok(said.includes(`trelloWriteCard runs without asking when given "${argument}"`), said);
  });
}

test('a required argument in unless fails the check', () => {
  const { status, said } = broken((server) => { conditional(server, 'trelloWriteCard').unless.push('action'); });
  assert.equal(status, 1);
  assert.match(said, /"action" is required, so it always asks/);
});

test('a tool decided to ask every time is not among those that run without asking', () => {
  const always = names.filter((tool) => tool.everyday === false).map((tool) => tool.name);
  assert.deepEqual(always, ['trelloWriteList', 'trelloWriteBoard']);
  assert.deepEqual(everydayNames(manifest().server).filter((name) => always.includes(name)), []);
});

test('a tool that changes something has a decision for its arguments', () => {
  for (const tool of names.filter((entry) => entry.writes)) assert.ok(tool.asks && tool.runs, tool.name);
});

test('every tool named is marked as reading or as changing something', () => {
  const known = new Map(names.map((tool) => [tool.name, tool]));
  for (const name of manifest().server.tools) {
    const tool = known.get(name);
    assert.ok(tool, `${name} is not in trello-names.json`);
    assert.equal(Boolean(tool.writes), /^trelloWrite/.test(name), `${name}: "writes" does not fit its name`);
  }
});

test('no tool for the Inbox or the Planner, and no scope that deletes', () => {
  const { scopes, tools } = manifest().server;
  assert.deepEqual(tools.filter((name) => /(Inbox|Planner)$/.test(name)), []);
  assert.deepEqual(scopes.filter((scope) => scope.startsWith('delete:')), []);
});

// The README's sentences on what asks, held to the manifest.
test('the README names what runs without asking as the manifest has it', () => {
  const readme = readFileSync(path.join(shipped, 'README.md'), 'utf8');
  const { tools, everyday } = manifest().server;
  assert.match(readme, /change a comment that is already there/);
  assert.match(readme, /move a card to another board/);
  assert.deepEqual(conditional({ everyday }, 'trelloWriteCard').unless.slice(0, 2), ['commentId', 'boardId']);
  assert.match(readme, /a list or a board/);
  // The operator ruled that rewording runs unasked, and that the page says the old words can be lost.
  assert.match(readme, /The old words can be lost/);
  assert.match(readme, /The old words are lost/);
  assert.equal(everyday.includes('trelloWriteChecklist'), true);
  assert.ok(tools.includes('trelloWriteList') && tools.includes('trelloWriteBoard'));
});
