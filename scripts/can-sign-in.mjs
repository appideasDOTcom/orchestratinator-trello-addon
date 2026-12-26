// Reads a service's public sign-in details, to see whether an add-on could
// sign in to its MCP server. It signs in to nothing and registers nothing.
//
//   node scripts/can-sign-in.mjs <the MCP server's address>
//
// It ends with 0 when every part the add-ons reference asks for is there, and
// with 1 when one is missing. A yes here is on paper: only the app's own
// check, and then a person's sign-in, show that it works.
const TIMEOUT_MS = 15000;
const PROBE = {
  jsonrpc: '2.0',
  id: 1,
  method: 'initialize',
  params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'probe', version: '0' } },
};

const say = (line) => process.stdout.write(`${line}\n`);
const stop = (line) => { say(`NO: ${line}`); process.exit(1); };

/** Fetches an address without following a redirect, or gives null when nothing answers. */
async function ask(address, options = {}) {
  try {
    return await fetch(address, { redirect: 'manual', signal: AbortSignal.timeout(TIMEOUT_MS), ...options });
  } catch {
    return null;
  }
}

/** Reads an address as JSON, or gives null when it is not there or is not JSON. */
async function json(address) {
  const answer = await ask(address);
  if (!answer || answer.status !== 200) return null;
  try { return await answer.json(); } catch { return null; }
}

const server = process.argv[2];
if (!server) {
  process.stderr.write('Give the MCP server\'s address, such as https://mcp.example.com/v1\n');
  process.exit(2);
}

const first = await ask(server, {
  method: 'POST',
  headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream' },
  body: JSON.stringify(PROBE),
});
if (!first) stop(`${server} did not answer.`);
const named = /resource_metadata="([^"]+)"/.exec(first.headers.get('www-authenticate') || '');
if (first.status !== 401 || !named) stop(`${server} answered ${first.status}, not a 401 that names its resource metadata.`);
say(`Resource metadata: ${named[1]}`);

const resource = await json(named[1]);
const issuer = resource?.authorization_servers?.[0];
if (!issuer) stop('the metadata names no authorization server.');
say(`Authorization server: ${issuer}`);
say(`Scopes it lists: ${(resource.scopes_supported || []).join(' ') || 'none'}`);

const { origin, pathname } = new URL(issuer);
const tail = pathname === '/' ? '' : pathname;
const auth = await json(`${origin}/.well-known/oauth-authorization-server${tail}`)
  || await json(`${origin}${tail}/.well-known/oauth-authorization-server`);
if (!auth) stop('the authorization server\'s metadata could not be read.');

const parts = [
  [`a program can register itself: ${auth.registration_endpoint || 'no address'}`, Boolean(auth.registration_endpoint)],
  ['with no secret (token method none)', (auth.token_endpoint_auth_methods_supported || []).includes('none')],
  ['PKCE with S256', (auth.code_challenge_methods_supported || []).includes('S256')],
];
for (const [line, there] of parts) say(`  ${there ? 'yes' : 'NO '}  ${line}`);
say(`Sign-in page: ${auth.authorization_endpoint || 'not given'}`);
say('sites must cover the server\'s host and the sign-in page\'s.');
const missing = parts.some(([, there]) => !there);
say(missing ? 'NO: see above.' : 'YES, on paper.');
process.exitCode = missing ? 1 : 0;
