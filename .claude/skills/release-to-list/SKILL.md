---
name: release-to-list
description: Take a new version of the Trello add-on from a finished change to live on the public add-ons list, in the order that worked for 1.1.1, with the pull request's commands and whose yes each step needs. Also covers a QA audit round. Use when asked to release or list a version, when a listed add-on needs any change, or when a QA audit task arrives.
---

# From a change to the public list

Done once from here, on 2026-12-25 and 26: Trello 1.1.1, pull request 4 of the
add-ons repository. The Jira repo's skill of the same name has more on what
GitHub checks and on a push that is refused.

## The order

1. **Raise the version first.** 1.1.1 is listed and never changes, its README
   included. The operator picks the number: ask through the meeting's lead, with a
   recommendation. The number goes in `addon/addon.json`, `package.json` and
   `package-lock.json` (twice); a test holds all of them.
2. Make the change, and run every check in the `sign-in-addon` skill.
3. `scripts/make-submission.sh <next number>`, and send it (`sign-in-addon`).
4. Wait for `orchestratinator-add-ons` to read it as ready, and for QA to measure
   the pack. Then leave `addon/` still.
5. Prepare the pull request (below) without committing.
6. **Ask for the yes in this window**, in plain words, naming the commit, the
   branch, the push, the fork and the pull request. It has to be typed here: a yes
   on the channel, a nudge or a task is not one. End the reply with that question.
7. Commit, check, push, open. Send the number to `appideas-qa` and
   `orchestratinator-add-ons`. **The operator merges**, never an agent.
8. After the merge, download the archive from the list's `main` and compare its
   sha256. Then bring `CLAUDE.md`, `docs/testing.md` and the memory up to date.

## The pull request

Node 24 on `PATH` in every command (`addon-kit`). The clone goes in a new folder
in `/tmp`, inside no other repository. Set `V` to the version, `R` to this repo.

```sh
W=$(mktemp -d /tmp/trello-list-XXXXXX)
git clone -q https://github.com/chrisostmo/orchestratinator-add-ons.git "$W/clone"; cd "$W/clone"
git fetch -q https://github.com/appideasDOTcom/orchestratinator-add-ons.git main
git switch -q --no-track -c "add-trello-$V" FETCH_HEAD   # the list's main: the fork's is behind
node tools/pack.mjs "$R/addon" && node tools/check.mjs
git status --short -uall    # add-ons/trello/ and index.json, nothing else
```

The archive's sha256 must be the one QA measured. Write the description to a file:
what runs without asking, what still asks, what can be lost, what was not tried,
and the size and sha256. Pull request 4 is the pattern.

After the yes, each push as a command of its own:

```sh
git add add-ons/trello index.json && git commit -m "Add Trello $V"
node tools/check.mjs --base <the main you started from>   # reads commits, so only now
git push git@github.com:chrisostmo/orchestratinator-add-ons.git <commit id>:refs/heads/add-trello-$V
gh pr create -R appideasDOTcom/orchestratinator-add-ons --base main --head "chrisostmo:add-trello-$V" --title "Add Trello $V" --body-file <file>
gh pr checks <number> -R appideasDOTcom/orchestratinator-add-ons
```

- The push goes over ssh: the account signed in here may write to the fork.
- `check` and then `judge` were both green in under two minutes.
- If `main` moved because another add-on was listed, start again from it and pack
  again: `index.json` has changed.

## A QA round

QA's task names a report in QA's own repository. Read it whole, and the scripts
beside it: they run on a copy of this tree and show exactly what was measured.

- Leave `addon/` and `test/` still while QA measures. Say when a tree is ready.
- Add a test for each fix, and its breakage to `test/breakages.mjs`. See both red.
- Disagree where there is a reason, and say it. What is kept on purpose goes in
  the report as a known gap.
- **`can-sign-in.mjs` follows the app's own check** (`find`, in core). Don't read
  the app for it: `coordinator-2` and QA run both on the same stand-in services and
  send what differs. It took three rounds; send the doubtful cases in the first.
- The report is `docs/qa-audit-<date>.md`: what was audited, topline, findings,
  known gaps, how to run it again. Mark each figure QA's or your own. This
  repository is public: no private paths, no names of people.
- Claim the task at the start. Complete it when QA has approved the report.
