---
name: addon-kit
description: Run the public add-ons list's own tools (validate, pack, check, call) against an add-on folder, from a scratch copy, on the right Node. Use before saying an add-on is verified, after a change to its folder, and when making a pack to hand over.
---

# The list's tools

Run on 2026-12-25 on the list's template, the listed Jira add-on and this repo's
`addon/`. Where a step was not run here, it says so.

## Node 24 first

The tools stop on an older Node with "This needs Node 24 or later". The default on
the development Mac was 20. Put a 24 first on `PATH` for the command, and leave
the machine's default alone:

```sh
N24=$(ls -d "$HOME"/.nvm/versions/node/v24.*/bin | tail -1); export PATH="$N24:$PATH"
```

The `PATH` lasts for one command only: put that line in each. On an older Node,
`npm test` here says "Could not find ... test/*.test.mjs", which looks like a
missing file and is the wrong Node.

## A copy to work in

The add-ons repository is read-only for this agent. From this repo's root, with it
checked out beside this one:

```sh
mkdir -p .scratch
rsync -a --delete --exclude .git ../orchestratinator-add-ons/ .scratch/orchestratinator-add-ons/
cd .scratch/orchestratinator-add-ons
```

Without it, clone https://github.com/appideasDOTcom/orchestratinator-add-ons. Git
ignores `.scratch/`, so keep nothing there that matters. Copy again before each
use: the tools change. `cd` carries over to the next command, so go back to the
root after.

## The tools

```sh
node tools/validate.mjs <folder>   # is it well formed? Starts a connector, calls no tool
node tools/pack.mjs <folder>       # writes add-ons/<id>/ and index.json in the copy
node tools/check.mjs               # the whole list, archives included
node tools/call.mjs <folder> <tool> '<arguments as JSON>' --set key=value
```

- **What good looks like:** "Jira 1.2.0 (jira): 13 tools. Nothing wrong.", then the
  calls that run without asking; and "1 add-on. Nothing wrong."
- **What bad looks like:** an unchanged copy of `template/` is refused with six
  lines and exit 1. Try it when you doubt the tools.
- **"Nothing wrong" means well formed.** It doesn't say that a tool works, that the
  README is true, or, for an add-on that signs in, that the service has those tools.
- **`pack` can do nothing and still end with 0.** "add-ons/jira already holds
  1.2.0." means it kept what was there. Look for the line with the size and sha256.
  `--again` packs over a version that is not listed yet; never use it on one that is
  (from the list's README, not run here).
- **`call` is a real call.** It changes things at the service, so on a real account
  it needs the operator's yes each time. A real key never goes in `--set`, which
  puts it on the command line: use `--set-env key=NAME`. It starts a program, so it
  is not for an add-on that signs in. `--stand-in <port>` sends its requests to a
  server of your own (neither option was run here).

## Handing over a pack

`scripts/make-submission.sh <number>` makes a submission file (the `sign-in-addon`
skill has the steps). `release-to-list` has those for the public list.
