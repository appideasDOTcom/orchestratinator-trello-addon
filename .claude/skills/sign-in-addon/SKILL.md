---
name: sign-in-addon
description: Build, change or release this add-on, which signs in to Trello's own MCP server and carries no program. Covers finding out from public pages whether a service can be signed in to, reading its tool list, deciding what runs without asking when tools choose by an `action` value, the checks, the run on a real board, and making a numbered submission. Use for any change under addon/ or test/, a new version, or another add-on of this kind.
---

# An add-on that signs in

How Trello 1.1.1 was made on 2026-12-25, in six submissions. The rules are the
add-ons repository's REFERENCE.md. This is what it does not say.

## Can the service be signed in to? (no sign-in needed)

```sh
node scripts/can-sign-in.mjs <the server's address>
```

It reads the server's refusal, its metadata (named there, or at the standard
address), and the authorization server's metadata, and says yes or no for each
part: a program can register itself, with no secret, with PKCE S256, and there is
a sign-in page and a token address, each on https. It also prints the scopes the server lists
and the hosts `sites` must cover. Tried on Trello's and Jira's servers (yes) and
on a plain website (no). QA found its first version wrong in eight cases, four of
them a false no, which sends an add-on toward a connector it doesn't need: before
believing a no, read which part it names. One no is stricter than the app's check
on purpose: a service whose token methods are listed without `none`. The app asks
to register anyway, and refuses if the service gives it another method. A yes is on paper:
the app's own yes or no is a script of core's, so ask `coordinator-2` to run it.

## The tool list needs a person

Only a sign-in gives `tools/list`. `coordinator-2` runs the script and the
operator presses. Keep the file in `.captures/`, never in git.

- **Ask for every scope the server lists first.** A subset of Trello's left the
  consent page's Accept disabled, with no error. Each try is a press by the
  operator, so don't narrow by trial. The README then says what the page lists and
  which of it the add-on gives no tool for.
- A service's public repository may name its tools, but not all of them and not
  their arguments. Trello's missed one.

## What runs without asking

Read every argument of every tool that writes, and what each is **used for**:

- An argument used only to move a thing somewhere other people can see it
  (`boardId` on a card's move) goes in `unless`, though it overwrites nothing.
- An argument only for an action the description names and the action list lacks
  goes in `unless` too: it costs nothing now.
- **When tools choose by an `action` value**, `unless` cannot tell one action from
  another. Say which actions that leaves unasked, to the list's owner and
  `coordinator-2`, and don't work round it. For Trello the operator ruled that
  rewording runs unasked and the README says the old words can be lost.
- Write each decision in `test/trello-names.json`. The tests hold the manifest to
  it, and hold the README's promises word for word: a new wording is a new reading.

## Checks

Node 24 first (see `addon-kit`). From the repo root:

```sh
npm install
npm test
npm run test:breakages
npm run lint
node test/check-names.mjs addon test/trello-names.json .captures/<the server's list>.json
```

`test:breakages` breaks a copy in one way at a time and wants red each time: about
a minute. Add a line to it for each new check. The three others can run at once.

The last one ends with 1 for a name or argument the server doesn't have. Then
`validate`, `pack` and `check` from a fresh copy of the list's repository
(`addon-kit`). None of these calls a tool.

## The README

Every sentence is read against the tool list and the real run, by three readers.
What they caught here: a claim about the sign-in page that one try didn't prove; a
thing an agent can do unasked that was left out because it failed on a free plan;
a button named that nobody had seen; a count of tools. Say only what was seen or
what the service's own page says, and give that page's address when asked.

## The run on a real board

`docs/testing.md` has the steps. They are run by the desktop app's developer, in a
hidden copy of the app with the add-on from a stand-in list, after the operator's
sign-in there. Ask for every call and answer, and for what asked.

- Give each step the tool and action you expect, and whether it should ask.
- Use awkward names: two lists with one name, quotes, words of the search language.
- Add a step for every "a person can undo it" the README leans on, and have a
  person do it. A card dragged out of the archive was still archived; Restore, in
  the card's menu, did it. The tool's read of the card is the proof.
- A search can lag a minute behind a write.
- What the run makes is named `orch-test`, in the workspace the operator named.

## A submission

1. Raise `version` in `addon/addon.json`, `package.json` and its lock for every one. The
   operator picks the number for the list: ask before packing it.
2. Run the checks, then `scripts/make-submission.sh <number>`. It copies the
   list's repository, runs `validate`, `pack` and `check`, writes the bundle to
   `.captures/submissions/`, prints both sums, and shows what differs from the
   submission before. It stops if `pack` made nothing (the list holds that
   version already) or the number was used. Packing 1.1.0 again gave the listed
   archive's sum, byte for byte.
3. Read what it says differs. "Nothing else changed" has to be seen.
4. `send_file` it to `orchestratinator-add-ons` and `coordinator-2`, with both
   sums, what changed, and what was seen on real Trello and by whom.
5. Keep it in `.captures/submissions/`, and its sums in `docs/testing.md`.

Getting a version onto the public list: the `release-to-list` skill.

## Another add-on of this kind

Copy `scripts/`, `test/`, `eslint.config.mjs`, `package.json` and these skills into
its repository, then change what names Trello: `test/trello-names.json`, the
address, sites, scopes and `promises` in `test/manifest.test.mjs`, the breakages
for `addon/`, and the pull request's names. `can-sign-in.mjs`, `check-names.mjs`
and `make-submission.sh` name no service. Start with `can-sign-in.mjs`, then the
tool list. Write the README's promises and their tests together: QA found that gap
here after the fact. Test every script from its first day, the helper ones too.
