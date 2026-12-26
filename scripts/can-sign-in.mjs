// Reads a service's public sign-in details, to see whether an add-on could
// sign in to its MCP server. It signs in to nothing and registers nothing.
//
//   node scripts/can-sign-in.mjs <the MCP server's address>
//
// It ends with 0 when every part the add-ons reference asks for is there, and
// with 1 when one is missing. A yes here is on paper: only the app's own
// check, and then a person's sign-in, show that it works.
//
// Where the details may be is in the MCP authorization standard, RFC 9728 (the
// server's) and RFC 8414 (the authorization server's).
const TIMEOUT_MS = 15000;
const PROBE = {
  jsonrpc: '2.0',
  id: 1,
  method: 'initialize',
  params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'probe', version: '0' } },
};

const say = (line) => process.stdout.write(`${line}\n`);
const stop = (line) => { say(`NO: ${line}`); process.exit(1); };
const url = (text) => (typeof text === 'string' ? URL.parse(text) : null);
const list = (value) => (Array.isArray(value) ? value : []);

const trimmed = (address) => address.pathname.replace(/\/+$/, '');

// Issuers are the same letter for letter, but for one slash at the end.
const unslashed = (text) => String(text).replace(/\/$/, '');

/** Whether metadata for one address holds for a server: the same host, at that path or under it. */
function covers(described, asked) {
  if (!described || described.hash || described.username || described.password) return false;
  if (described.search) return described.href === asked.href;
  return described.origin === asked.origin && `${trimmed(asked)}/`.startsWith(`${trimmed(described)}/`);
}

/** Fetches an address without following a redirect, or gives null when nothing answers. */
async function ask(address, options = {}) {
  try {
    return await fetch(address, { redirect: 'manual', signal: AbortSignal.timeout(TIMEOUT_MS), ...options });
  } catch {
    return null;
  }
}

/** Reads the first of some addresses that gives a JSON object, or gives null. */
async function firstJson(addresses) {
  for (const address of addresses) {
    const answer = await ask(address);
    if (answer?.status !== 200) continue;
    const found = await answer.json().catch(() => null);
    if (found && typeof found === 'object') return { address, found };
  }
  return null;
}

const server = url(process.argv[2]);
if (!server) {
  process.stderr.write('Give the MCP server\'s address, such as https://mcp.example.com/v1\n');
  process.exit(2);
}
// Plain http is only for a stand-in on this computer.
const safe = (text) => {
  const address = url(text);
  return Boolean(address) && (address.protocol === 'https:' || address.hostname === '127.0.0.1');
};
if (!safe(server.href)) stop(`${server.href} is not an https address.`);

const first = await ask(server, {
  method: 'POST',
  headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream' },
  body: JSON.stringify(PROBE),
});
if (!first) stop(`${server.href} did not answer.`);
await first.body?.cancel();
// The app goes on after any refusal, not only a 401. These are not refusals.
if (first.status < 400 || first.status >= 500 || [408, 429].includes(first.status)) {
  stop(`${server.href} answered ${first.status}, not the refusal of a server that people sign in to.`);
}

// The refusal may name the metadata, with quotes or without. If it doesn't, the
// metadata has two standard addresses.
const header = first.headers.get('www-authenticate') || '';
const named = /resource_metadata\s*=\s*(?:"([^"]*)"|([^\s,"]+))/i.exec(header);
const path = trimmed(server);
const about = named
  ? [named[1] ?? named[2]]
  : [...new Set([`${server.origin}/.well-known/oauth-protected-resource${path}`, `${server.origin}/.well-known/oauth-protected-resource`])];
if (!about.every(safe)) stop(`the refusal names "${about[0]}" for its metadata, which is not an https address.`);
const resource = await firstJson(about);
if (!resource) stop(`its metadata could not be read. Looked at ${about.join(' and ')}`);
say(`Resource metadata: ${resource.address}${named ? '' : ' (the refusal does not name it)'}`);
if (!covers(url(resource.found.resource), server)) {
  stop(`the metadata describes ${resource.found.resource || 'no server'}, not ${server.href}`);
}

const namedIssuer = list(resource.found.authorization_servers)[0];
const issuer = url(namedIssuer);
if (!issuer) stop('the metadata names no authorization server.');
if (!safe(issuer.href)) stop(`its authorization server, ${issuer.href}, is not an https address.`);
if (issuer.search || issuer.hash) stop(`its authorization server, ${issuer.href}, has a query or a fragment in its address.`);
say(`Authorization server: ${issuer.href}`);
say(`Scopes it lists: ${[resource.found.scopes_supported || []].flat().join(' ') || 'none'}`);

const tail = trimmed(issuer);
const answer = await firstJson([...new Set([
  `${issuer.origin}/.well-known/oauth-authorization-server${tail}`,
  `${issuer.origin}${tail}/.well-known/oauth-authorization-server`,
  `${issuer.origin}/.well-known/openid-configuration${tail}`,
  `${issuer.origin}${tail}/.well-known/openid-configuration`,
])]);
if (!answer) stop('the authorization server\'s metadata could not be read.');
const auth = answer.found;

// A server that leaves out its token methods is not refused: the app tries it.
const methods = auth.token_endpoint_auth_methods_supported;
const fragment = Boolean(url(auth.authorization_endpoint)?.hash);
const responses = auth.response_types_supported;
const place = (text) => (text ? `${text}${safe(text) ? '' : ' (not an https address)'}` : 'no address');
const parts = [
  [`it describes the authorization server that was asked about: ${auth.issuer || 'no name'}`, unslashed(auth.issuer) === unslashed(namedIssuer)],
  [`a program can register itself: ${place(auth.registration_endpoint)}`, safe(auth.registration_endpoint)],
  [`with no secret (token method none)${methods === undefined ? ': it does not say, so only a sign-in shows it' : ''}`, methods === undefined || list(methods).includes('none')],
  ['PKCE with S256', list(auth.code_challenge_methods_supported).includes('S256')],
  [`a sign-in page: ${place(auth.authorization_endpoint)}${fragment ? ' (it has a fragment)' : ''}`, safe(auth.authorization_endpoint) && !fragment],
  [`an address that gives tokens: ${place(auth.token_endpoint)}`, safe(auth.token_endpoint)],
  ['a sign-in that answers with a code', !Array.isArray(responses) || responses.includes('code')],
];
if (auth.revocation_endpoint) {
  parts.push([`an address that ends a sign-in: ${place(auth.revocation_endpoint)}`, safe(auth.revocation_endpoint)]);
}
for (const [line, there] of parts) say(`  ${there ? 'yes' : 'NO '}  ${line}`);
const hosts = [server.href, issuer.href, auth.registration_endpoint, auth.authorization_endpoint, auth.token_endpoint, auth.revocation_endpoint];
say(`sites must cover: ${[...new Set(hosts.map((text) => url(text)?.hostname).filter(Boolean))].join(', ')}`);
const missing = parts.some(([, there]) => !there);
say(missing ? 'NO: see above.' : 'YES, on paper.');
process.exitCode = missing ? 1 : 0;
