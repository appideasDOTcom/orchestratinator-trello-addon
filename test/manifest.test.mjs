// The add-on has no code. What can be held here is its manifest, against the
// names in trello-names.json, and its README's promises. Rows that break a copy
// of the manifest, or a list, show that the check fails and not only passes.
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

const check = (folder, ...lists) => {
  const { status, stdout, stderr } = spawnSync(process.execPath, [path.join(here, 'check-names.mjs'), folder, ...(lists.length ? lists : [namesFile])], { encoding: 'utf8' });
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

test('every tool offered runs without asking, but for those decided to ask every time', () => {
  const { everyday, tools } = manifest().server;
  const always = names.filter((tool) => tool.everyday === false).map((tool) => tool.name);
  assert.deepEqual(tools.filter((name) => !everydayNames({ everyday }).includes(name)), always);
});

// What the sign-in rests on. A change here can mean that nobody can sign in,
// and only a person's try would show it, so each is written down a second time.
test('the sign-in is to Trello\'s own server, and sites covers it and Atlassian\'s page', () => {
  const { server, sites } = manifest();
  assert.equal(server.type, 'remote');
  assert.equal(server.url, 'https://mcp.trello.com/v1');
  assert.deepEqual(sites, ['trello.com', 'atlassian.com']);
});

test('it asks for all twelve scopes: with seven, Atlassian\'s page kept Accept disabled', () => {
  assert.deepEqual([...manifest().server.scopes].sort(), [
    'offline_access',
    'read:account',
    'read:board:trello',
    'read:me',
    'read:member.inbox:trello',
    'read:member.planner:trello',
    'read:member:trello',
    'read:organization:trello',
    'write:board:trello',
    'write:member.inbox:trello',
    'write:member.planner:trello',
    'write:organization:trello',
  ]);
});

test('the lowest app version it names is 0.20.0', () => {
  assert.deepEqual(manifest().compatibility, { orchestratinator: '>=0.20.0' });
});

test('package.json and its lock have the manifest\'s version', () => {
  const read = (file) => JSON.parse(readFileSync(path.join(here, '..', file), 'utf8'));
  const { version } = manifest();
  const lock = read('package-lock.json');
  assert.deepEqual([read('package.json').version, lock.version, lock.packages[''].version], [version, version, version]);
});

// check-names.mjs with a second list, in the form a service answers in.
const answered = (change) => {
  const tools = names.map(({ name, asks = [], runs = [], required = [] }) => ({
    name,
    inputSchema: { properties: Object.fromEntries([...asks, ...runs].map((argument) => [argument, {}])), required },
  }));
  change(new Map(tools.map((tool) => [tool.name, tool])));
  const file = path.join(copy, 'answered.json');
  writeFileSync(file, JSON.stringify({ tools }));
  return file;
};

test('a service\'s list that fits passes, and an argument it adds or drops fails the check', () => {
  const same = check(shipped, namesFile, answered(() => {}));
  assert.equal(same.status, 0, same.said);
  const more = check(shipped, namesFile, answered((tools) => { tools.get('trelloWriteChecklist').inputSchema.properties.boardId = {}; }));
  assert.equal(more.status, 1);
  assert.match(more.said, /WRONG {2}trelloWriteChecklist: the lists differ on boardId$/m);
  const fewer = check(shipped, namesFile, answered((tools) => { delete tools.get('trelloWriteBoard').inputSchema.properties.color; }));
  assert.equal(fewer.status, 1);
  assert.match(fewer.said, /WRONG {2}trelloWriteBoard: the lists differ on color$/m);
});

test('the check without a list to hold the names to is an error', () => {
  const { status } = spawnSync(process.execPath, [path.join(here, 'check-names.mjs'), shipped], { encoding: 'utf8' });
  assert.equal(status, 2);
});

test('an unless that no list can check fails the check', () => {
  const bare = path.join(copy, 'bare.json');
  writeFileSync(bare, JSON.stringify(names.map(({ name }) => ({ name }))));
  const { status, said } = check(shipped, bare);
  assert.equal(status, 1);
  assert.match(said, /WRONG {2}trelloWriteCard: no list gives its arguments, so its unless is unchecked/);
});

test('an entry with no unless, a misspelt one, or a tool named twice fails the check', () => {
  const rows = [
    [(server) => { delete conditional(server, 'trelloWriteCard').unless; }, /trelloWriteCard is in server\.everyday with no "unless"/],
    [(server) => { const entry = conditional(server, 'trelloWriteCard'); entry.unles = entry.unless; delete entry.unless; }, /trelloWriteCard is in server\.everyday with no "unless"/],
    [(server) => { server.everyday.unshift('trelloWriteCard'); }, /trelloWriteCard is in server\.everyday twice/],
    [(server) => { server.tools.push('trelloReadCard'); }, /trelloReadCard is in server\.tools twice/],
  ];
  for (const [change, words] of rows) {
    const { status, said } = broken(change);
    assert.equal(status, 1, said);
    assert.match(said, words);
    assert.doesNotMatch(said, /trelloWriteCard: always asks/);
  }
});

// The README's promises and warnings, word for word. Each was read against the
// tool list and the run on a real board, so a new wording is a new reading:
// change the sentence here only after that. This cannot see a sentence added
// elsewhere that says the opposite.
const promises = {
  'what it cannot do': 'The add-on can\'t delete anything, upload a file, or put a member on a card.',
  'what runs without asking': 'When you add Trello from the public list, agents on the floors you choose find and read boards, lists and cards, and file, edit, move, mark done, archive and comment on cards, and change their checklists, **without asking you**.',
  'what still asks': 'They **still ask** before they change a comment that is already there, before they move a card to another board, and before anything they do to a list or a board.',
  'seeing people': '- **See people.** Your own Trello profile, which can include your email address; another person\'s profile; and who is on a card, a board or a workspace.',
  'archiving': '- **Archive a card.** It leaves the board. You can put it back on the board from the board\'s archived items. An agent can find an archived card and can\'t put it back.',
  // The operator ruled that rewording runs unasked, and that the page says the old words can be lost.
  'rewording a card': '- **Replace a card\'s name or description.** The old words can be lost: Trello\'s own screens don\'t show them, and the agent can\'t read them back.',
  'rewording a checklist': '- **Replace the name of a checklist or the words of one of its items.** The old words are lost.',
  'a checklist item\'s person and date': '- **Give a checklist item to a person on the board, or set its due date**, on Trello\'s Standard, Premium and Enterprise plans.',
  'a zip or a folder': 'If you add Trello from a zip or a folder, none of this applies: your agents ask as they do for any other tool.',
  'other people\'s words': '**Text other people write in Trello reaches your agents.** A card or a comment can hold words meant to steer an agent, and the agent can then change cards as you.',
  'guests on a floor': '**People you invite to a floor can ask its agents to use Trello too**, and the agents then act as you, not as them.',
  'acting as you': 'The agents act as you, and can see and change what you can in the workspaces you chose.',
  'what Atlassian can change': 'Atlassian can change what its tools do without a new version of this add-on.',
};
for (const [what, sentence] of Object.entries(promises)) {
  test(`the README says, word for word: ${what}`, () => {
    const readme = readFileSync(path.join(shipped, 'README.md'), 'utf8');
    assert.ok(readme.includes(sentence), `not in the README: ${sentence}`);
  });
}

test('the README\'s sentence on what still asks fits the manifest', () => {
  const { tools, everyday } = manifest().server;
  assert.deepEqual(conditional({ everyday }, 'trelloWriteCard').unless.slice(0, 2), ['commentId', 'boardId']);
  assert.ok(tools.includes('trelloWriteList') && tools.includes('trelloWriteBoard'));
});
