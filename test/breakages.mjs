// Breaks a copy of this repository in one way at a time, and expects npm test's
// rows to go red each time. A breakage that stays green is a check that does
// not check.
//
//   npm run test:breakages
//
// It works in a temporary folder, several copies at once, and changes nothing here.
// It ends with 1 when a breakage stays green or its text is no longer there.
// Add a line for each new check.
import { spawn } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { availableParallelism, tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const MANIFEST = 'test/manifest.test.mjs';
const SCRIPTS = 'test/scripts.test.mjs';
const TOGETHER = Math.max(2, availableParallelism() - 2);

// For each file: the tests that hold it, then [text there now, text instead].
const breakages = {
  'addon/addon.json': [MANIFEST, [
    ['https://mcp.trello.com/v1', 'https://mcp.trello.com/v2'],
    ['"type": "remote"', '"type": "node"'],
    [',\n    "atlassian.com"', ''],
    [',\n      "write:member.planner:trello"', ''],
    ['>=0.20.0', '>=0.1.0'],
    ['"version": "', '"version": "9'],
    ['"commentId", ', ''],
    ['"boardId", ', ''],
    ['"unless"', '"unles"'],
    [',\n      "trelloWriteBoard"\n', ',\n      "trelloWriteInbox"\n'],
    ['"everyday": [\n      "trelloReadMember",', '"everyday": ['],
    ['"everyday": [', '"everyday": [\n      "trelloWriteCard",'],
    ['"everyday": [', '"everyday": [\n      "trelloWriteList",'],
  ]],
  'addon/README.md': [MANIFEST, [
    ['They **still ask** before', 'They **do not ask** before'],
    ['The add-on can\'t delete anything, upload', 'The add-on can delete cards, upload'],
    ['The old words can be lost', 'The old words are kept'],
    ['The old words are lost', 'The old words are kept'],
    ['- **See people.**', '- **See boards.**'],
    ['- **Archive a card.**', '- **Find a card.**'],
    ['none of this applies', 'this applies too'],
    ['**Text other people write in Trello reaches your agents.**', ''],
    ['**People you invite to a floor can ask its agents to use Trello too**', ''],
  ]],
  'package-lock.json': [MANIFEST, [['"version": "', '"version": "9']]],
  'test/check-names.mjs': [MANIFEST, [
    ['for (const name of twice(server.tools)) fault', 'for (const name of []) fault'],
    ['for (const name of twice(entries.map(({ tool }) => tool))) fault', 'for (const name of []) fault'],
    ['if (!Array.isArray(unless)) fault', 'if (false) fault'],
    ['if (!server.tools.includes(name)) fault', 'if (false) fault'],
    ['if (differ.length) fault', 'if (false) fault'],
    ['if (unless.length && !told.length) fault', 'if (false) fault'],
    ['if (!unless.includes(argument)) fault', 'if (false) fault'],
    ['!takes.includes(argument))) fault', 'false)) fault'],
    ['required.includes(argument))) fault', 'false)) fault'],
    ['process.exit(2)', 'process.exit(0)'],
    ['wrong ? 1 : 0', '0'],
  ]],
  'scripts/make-submission.sh': [SCRIPTS, [
    ['\'\' | 0* | *[!0-9]*)', '\'\')'],
    ['0* | ', ''],
  ]],
  'scripts/can-sign-in.mjs': [SCRIPTS, [
    ['first.status < 400 || ', ''],
    ['first.status < 400 ||', 'first.status !== 401 ||'],
    ['|| first.status >= 500 ', ''],
    ['[408, 429]', '[429]'],
    ['[408, 429]', '[408]'],
    ['|([^\\s,"]+)', ''],
    ['if (!about.every(safe)) stop', 'if (false) stop'],
    [', `${server.origin}/.well-known/oauth-protected-resource`]', ']'],
    ['`${server.origin}/.well-known/oauth-protected-resource${path}`, ', ''],
    ['described.hash || ', ''],
    ['described.username || ', ''],
    ['if (described.search) return described.href === asked.href;', ''],
    ['described.origin === asked.origin && ', ''],
    ['address.pathname.replace(/\\/+$/, \'\')', 'address.pathname'],
    ['`${trimmed(asked)}/`.startsWith(`${trimmed(described)}/`)', 'trimmed(asked).startsWith(trimmed(described))'],
    ['if (!issuer) stop', 'if (false) stop'],
    ['if (!safe(issuer.href)) stop', 'if (false) stop'],
    ['issuer.search || ', ''],
    [' || issuer.hash', ''],
    ['[resource.found.scopes_supported || []].flat()', '(resource.found.scopes_supported || [])'],
    ['  `${issuer.origin}/.well-known/oauth-authorization-server${tail}`,\n', ''],
    ['  `${issuer.origin}${tail}/.well-known/oauth-authorization-server`,\n', ''],
    ['  `${issuer.origin}/.well-known/openid-configuration${tail}`,\n', ''],
    ['  `${issuer.origin}${tail}/.well-known/openid-configuration`,\n', ''],
    ['String(text).replace(/\\/$/, \'\')', 'String(text)'],
    ['unslashed(auth.issuer) === unslashed(namedIssuer)', 'true'],
    [', safe(auth.registration_endpoint)]', ', true]'],
    ['methods === undefined || list(methods)', 'list(methods)'],
    ['list(methods).includes(\'none\')', 'true'],
    ['list(auth.code_challenge_methods_supported).includes(\'S256\')', 'true'],
    ['safe(auth.authorization_endpoint) && !fragment', 'true'],
    [' && !fragment', ''],
    [', safe(auth.token_endpoint)]', ', true]'],
    ['!Array.isArray(responses) || responses.includes(\'code\')', 'true'],
    [', safe(auth.revocation_endpoint)]', ', true]'],
    [', auth.revocation_endpoint]', ']'],
    ['missing ? 1 : 0', '0'],
  ]],
};

const work = mkdtempSync(path.join(tmpdir(), 'trello-breakages-'));
const queue = Object.entries(breakages).flatMap(([file, [tests, changes]]) => changes.map(([now, instead]) => ({ file, tests, now, instead })));
const total = queue.length;
const say = (line) => process.stdout.write(`${line}\n`);
let wrong = 0;

async function one({ file, tests, now, instead }, number) {
  const copy = path.join(work, String(number));
  mkdirSync(copy);
  for (const part of ['addon', 'scripts', 'test', 'package.json', 'package-lock.json']) {
    cpSync(path.join(root, part), path.join(copy, part), { recursive: true });
  }
  const text = readFileSync(path.join(copy, file), 'utf8');
  if (!text.includes(now)) {
    wrong += 1;
    say(`NOT THERE  ${file}: ${now.trim()}`);
    return;
  }
  writeFileSync(path.join(copy, file), text.replace(now, () => instead));
  const status = await new Promise((resolve, reject) => {
    spawn(process.execPath, ['--test', tests], { cwd: copy, stdio: 'ignore' }).on('error', reject).on('close', resolve);
  });
  if (status === 0) {
    wrong += 1;
    say(`GREEN      ${file}: ${now.trim()}`);
  }
}

try {
  await Promise.all(Array.from({ length: TOGETHER }, async () => {
    while (queue.length) await one(queue.shift(), queue.length);
  }));
} finally {
  rmSync(work, { recursive: true, force: true });
}
say(`${total} breakages, ${total - wrong} red.`);
process.exitCode = wrong ? 1 : 0;
