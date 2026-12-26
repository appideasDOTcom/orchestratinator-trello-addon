// The two scripts in scripts/, each run as a person runs it. can-sign-in.mjs
// asks a stand-in service on this computer; nothing here leaves it.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import http from 'node:http';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const scripts = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'scripts');

const run = (command, args) => new Promise((resolve, reject) => {
  const child = spawn(command, args);
  let said = '';
  for (const stream of [child.stdout, child.stderr]) stream.on('data', (data) => { said += data; });
  child.on('error', reject);
  child.on('close', (status) => resolve({ status, said }));
});

const RESOURCE = '/.well-known/oauth-protected-resource';
const AUTH = '/.well-known/oauth-authorization-server';
const OPENID = '/.well-known/openid-configuration';

// A service that can be signed in to: its server at /v1, and what each address
// answers. A case changes it before it is asked.
async function ask(change = () => {}) {
  const server = http.createServer((request, response) => {
    request.resume();
    const found = service.pages[request.url];
    if (request.url === service.asked) {
      response.writeHead(service.status, service.header ? { 'www-authenticate': service.header } : {});
      response.end();
    } else {
      response.writeHead(found === undefined ? 404 : 200, { 'content-type': 'application/json' });
      response.end(typeof found === 'string' ? found : JSON.stringify(found));
    }
  });
  await new Promise((resolve) => { server.listen(0, '127.0.0.1', resolve); });
  const at = `http://127.0.0.1:${server.address().port}`;
  const service = {
    at,
    asked: '/v1',
    status: 401,
    header: `Bearer error="invalid_token", resource_metadata="${at}${RESOURCE}/v1"`,
    pages: {
      [`${RESOURCE}/v1`]: { resource: `${at}/v1`, authorization_servers: [at], scopes_supported: ['read:a', 'write:a'] },
      [AUTH]: {
        issuer: at,
        registration_endpoint: `${at}/register`,
        authorization_endpoint: `${at}/authorize`,
        token_endpoint: `${at}/token`,
        token_endpoint_auth_methods_supported: ['none'],
        code_challenge_methods_supported: ['S256'],
      },
    },
  };
  change(service, service.pages[`${RESOURCE}/v1`], service.pages[AUTH]);
  try {
    return await run(process.execPath, [path.join(scripts, 'can-sign-in.mjs'), `${at}${service.asked}`]);
  } finally {
    server.closeAllConnections();
    server.close();
  }
}
const move = (pages, from, to) => { pages[to] = pages[from]; delete pages[from]; };

// Only the 401 leads to this address, so a name that was not read is a no.
const elsewhere = (service, quote) => {
  service.header = `Bearer resource_metadata=${quote}${service.at}/elsewhere${quote}, error="invalid_token"`;
  move(service.pages, `${RESOURCE}/v1`, '/elsewhere');
};

const yes = {
  'everything there': [() => {}, /Scopes it lists: read:a write:a/],
  'metadata at an address of its own, named in quotes': [(service) => elsewhere(service, '"'), /Resource metadata: .*\/elsewhere$/m],
  'metadata at an address of its own, named without quotes': [(service) => elsewhere(service, ''), /Resource metadata: .*\/elsewhere$/m],
  'a 401 that names no metadata, which is at the server\'s own standard address': [(service) => { service.header = 'Bearer'; }, /the refusal does not name it/],
  'a 401 with no header, and metadata at the host\'s standard address': [(service) => { service.header = ''; move(service.pages, `${RESOURCE}/v1`, RESOURCE); }],
  'only openid-configuration': [(service) => move(service.pages, AUTH, OPENID)],
  'token methods it does not state': [(service, resource, auth) => { delete auth.token_endpoint_auth_methods_supported; }, /it does not say, so only a sign-in shows it/],
  'scopes given as text': [(service, resource) => { resource.scopes_supported = 'read:a write:a'; }, /Scopes it lists: read:a write:a/],
  'no scopes': [(service, resource) => { delete resource.scopes_supported; }, /Scopes it lists: none/],
};
for (const status of [400, 403, 404]) {
  yes[`a server that refuses with ${status}`] = [(service) => { service.status = status; }];
}
for (const [resource, asked] of [['', '/v1'], ['/', '/v1'], ['/v1/', '/v1'], ['/v1', '/v1/'], ['/v1', '/v1/mcp'], ['/v1?a=1', '/v1?a=1']]) {
  yes[`metadata for "${resource}" when asked about ${asked}`] = [(service, found) => { found.resource = `${service.at}${resource}`; service.asked = asked; }];
}
for (const [named, own] of [['/tenant', '/tenant/'], ['/tenant/', '/tenant'], ['', '/']]) {
  yes[`an issuer named "${named}" that calls itself "${own}"`] = [(service, resource, auth) => {
    resource.authorization_servers = [`${service.at}${named}`];
    auth.issuer = `${service.at}${own}`;
    if (named) move(service.pages, AUTH, `${AUTH}/tenant`);
  }];
}
yes['response types with code among them'] = [(service, resource, auth) => { auth.response_types_supported = ['token', 'code']; }];
yes['an address that ends a sign-in, on another host'] = [(service, resource, auth) => { auth.revocation_endpoint = 'https://end.example/r'; }, /^sites must cover: .*end\.example/m];
for (const [where, tailed] of [['after', (tail) => `${tail}${AUTH}`], ['before', (tail) => `${AUTH}${tail}`], ['before, openid-configuration', (tail) => `${OPENID}${tail}`], ['after, openid-configuration', (tail) => `${tail}${OPENID}`]]) {
  yes[`an authorization server with a path, the standard address ${where}`] = [(service, resource, auth) => {
    resource.authorization_servers = [`${service.at}/tenant`];
    auth.issuer = `${service.at}/tenant`;
    move(service.pages, AUTH, tailed('/tenant'));
  }];
}
for (const [name, [change, words = /YES/]] of Object.entries(yes)) {
  test(`can-sign-in says yes to ${name}`, async () => {
    const { status, said } = await ask(change);
    assert.equal(status, 0, said);
    assert.match(said, /^YES, on paper\.$/m);
    assert.match(said, words);
  });
}

const without = (key) => (service, resource, auth) => { delete auth[key]; };
const no = {
  'a sign-in page with a fragment': [(service, resource, auth) => { auth.authorization_endpoint += '#a'; }, /NO {3}a sign-in page: .*it has a fragment/],
  'an authorization server with a query': [(service, resource, auth) => { resource.authorization_servers[0] += '/?a=1'; auth.issuer += '/?a=1'; }, /has a query or a fragment/],
  'an authorization server with a fragment': [(service, resource, auth) => { resource.authorization_servers[0] += '/#a'; auth.issuer += '/#a'; }, /has a query or a fragment/],
  'an issuer with another path': [(service, resource, auth) => { auth.issuer += '/other'; }, /NO {3}it describes the authorization server/],
  'response types without code': [(service, resource, auth) => { auth.response_types_supported = ['token']; }, /NO {3}a sign-in that answers with a code/],
  'an address that ends a sign-in and is not https': [(service, resource, auth) => { auth.revocation_endpoint = 'http://end.example/r'; }, /NO {3}an address that ends a sign-in: .*not an https address/],
  'a server that asks for no sign-in': [(service) => { service.status = 200; }, /answered 200, not the refusal/],
  'a server that sends the question elsewhere': [(service) => { service.status = 302; }, /answered 302, not the refusal/],
  'metadata at an address that is not https': [(service) => { service.header = 'Bearer resource_metadata="http://other.example/x"'; }, /which is not an https address/],
  'no metadata anywhere': [(service) => { service.header = ''; service.pages = {}; }, /its metadata could not be read/],
  'metadata that is not JSON': [(service) => { service.pages[`${RESOURCE}/v1`] = '<html>'; }, /its metadata could not be read/],
  'metadata for another server': [(service, resource) => { resource.resource = 'https://other.example/v1'; }, /describes https:\/\/other\.example\/v1, not/],
  'metadata that names no server': [(service, resource) => { delete resource.resource; }, /describes no server, not/],
  'no authorization server': [(service, resource) => { resource.authorization_servers = []; }, /names no authorization server/],
  'an authorization server that is not an address': [(service, resource) => { resource.authorization_servers = ['auth']; }, /names no authorization server/],
  'an authorization server that is not https': [(service, resource) => { resource.authorization_servers = ['http://auth.example']; }, /auth\.example\/, is not an https address/],
  'an authorization server with no metadata': [(service) => { delete service.pages[AUTH]; }, /authorization server's metadata could not be read/],
  'metadata for another issuer': [(service, resource, auth) => { auth.issuer = 'https://other.example'; }, /NO {3}it describes the authorization server that was asked about: https:\/\/other\.example/],
  'no way to register': [without('registration_endpoint'), /NO {3}a program can register itself: no address/],
  'token methods that all need a secret': [(service, resource, auth) => { auth.token_endpoint_auth_methods_supported = ['client_secret_basic']; }, /NO {3}with no secret/],
  'no PKCE with S256': [without('code_challenge_methods_supported'), /NO {3}PKCE with S256/],
  'no sign-in page': [without('authorization_endpoint'), /NO {3}a sign-in page: no address/],
  'a sign-in page that is not https': [(service, resource, auth) => { auth.authorization_endpoint = 'http://auth.example/a'; }, /NO {3}a sign-in page: .*not an https address/],
  'no token address': [without('token_endpoint'), /NO {3}an address that gives tokens: no address/],
};
for (const status of [408, 429, 500, 503]) {
  no[`a server that answers ${status}`] = [(service) => { service.status = status; }, new RegExp(`answered ${status}, not the refusal`)];
}
for (const [resource, asked] of [['/v2', '/v1'], ['/v1', '/v10'], ['/v1/mcp', '/v1'], ['/v1?a=1', '/v1'], ['/v1#a', '/v1']]) {
  no[`metadata for "${resource}" when asked about ${asked}`] = [(service, found) => { found.resource = `${service.at}${resource}`; service.asked = asked; }, /the metadata describes /];
}
no['metadata for an address with a name in it'] = [(service, resource) => { resource.resource = resource.resource.replace('//', '//someone@'); }, /the metadata describes /];
for (const [name, [change, words]] of Object.entries(no)) {
  test(`can-sign-in says no to ${name}`, async () => {
    const { status, said } = await ask(change);
    assert.equal(status, 1, said);
    assert.match(said, /^NO: /m);
    assert.match(said, words);
  });
}

test('can-sign-in needs an address, and one that is https', async () => {
  const script = path.join(scripts, 'can-sign-in.mjs');
  assert.equal((await run(process.execPath, [script])).status, 2);
  assert.equal((await run(process.execPath, [script, 'mcp.example.com'])).status, 2);
  const plain = await run(process.execPath, [script, 'http://mcp.example.com/v1']);
  assert.equal(plain.status, 1);
  assert.match(plain.said, /is not an https address/);
});

for (const number of ['five', '5a', '0', '08', '-1', '']) {
  test(`make-submission refuses "${number}" as a number before it does anything`, async () => {
    // The folder does not exist, so a number that got past the check says so.
    const { status, said } = await run('sh', [path.join(scripts, 'make-submission.sh'), number, '/no-such-folder']);
    assert.equal(status, 2, said);
    assert.match(said, /Give the submission number/);
  });
}

test('make-submission takes a number, and then looks for the list', async () => {
  const { status, said } = await run('sh', [path.join(scripts, 'make-submission.sh'), '10', '/no-such-folder']);
  assert.equal(status, 2, said);
  assert.match(said, /No add-ons repository at \/no-such-folder/);
});
