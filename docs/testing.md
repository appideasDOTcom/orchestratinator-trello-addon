# Testing

## What "it works" rests on

| Check | What it shows | What it does not |
|---|---|---|
| `npm test` | Every tool the manifest names is in `test/trello-names.json`; every argument decided to ask is in `unless`; the tools decided to ask every time are not everyday, and every other tool is. The server's address, the twelve scopes, `sites` and the lowest app version are as written down. Thirteen of the README's promises and warnings are there word for word (`promises` in `test/manifest.test.mjs`). Broken copies of the manifest are seen to fail. `can-sign-in.mjs` answers as it should for a stand-in service with one thing changed at a time, and `make-submission.sh` refuses what is not a number | Whether Trello's server still has those names: no tool is called. Whether a README sentence is true, or is contradicted by a new one elsewhere. Whether `can-sign-in.mjs` agrees with the app. Packing |
| `node test/check-names.mjs addon test/trello-names.json <the server's list>` | The same, held to a tool list the server answered with | That list needs a person's sign-in, and is not kept in this repository |
| `npm run test:breakages` | 73 breakages of a copy, one at a time, each of which turns a test red | A fault nobody thought to make |
| `npm run lint` | ESLint's recommended rules and six more, with inline switches turned off | |
| The add-ons list's `validate`, `pack`, `check` | The folder is a well-formed add-on, and the archive holds exactly its files | They read the folder only: no sign-in, no tool |
| A run on a real board (below) | What the tools do | |

The add-on has no program. Its behaviour is Trello's server and the app.

## Run it

Node 24 or later must be the `node` on your path.

```
npm install
npm test
npm run test:breakages
npm run lint
```

For the list's tools, see the README of
https://github.com/appideasDOTcom/orchestratinator-add-ons.

## Results

| Date | What | `npm test` | Lint | Names against the server's list | `validate` | `pack` | `check` |
|---|---|---|---|---|---|---|---|
| 2026-12-25 | Submission 6, version 1.1.1, on the public list since 2026-12-26: one README line, that agents can see people, from QA's audit; the number is the operator's. The tests and scripts were reworked after the same audit | 106 of 106 | clean | "11 tools. Nothing wrong." | "Trello 1.1.1 (trello): 11 tools. Nothing wrong." | `trello-1.1.1.tgz`, 3384 bytes, sha256 `6628e68c492d8e7eb1ac329126c2df8e142e16ac3c8a01ba6b93ec608ba95e8e` | "2 add-ons. Nothing wrong." |
| 2026-12-25 | Submission 5, version 1.1.0: the number the operator chose for the list, and the archive sentence names no button | 15 of 15 | clean | "11 tools. Nothing wrong." | "Trello 1.1.0 (trello): 11 tools. Nothing wrong." | `trello-1.1.0.tgz`, 3320 bytes, sha256 `fa4f3c2ae078f18fd84dde238720a25a4525b882ff50aa0b1d1bbd06a8dce996` | "2 add-ons. Nothing wrong." |
| 2026-12-25 | Submission 4, version 1.0.0: the version for the list, and one README sentence on checklist items on paid plans | 15 of 15 | clean | "11 tools. Nothing wrong." | "Trello 1.0.0 (trello): 11 tools. Nothing wrong." | `trello-1.0.0.tgz`, 3321 bytes, sha256 `bf8966b4086cc6e9aae38edc8c0cedd3d75d8c94ca2978212986f683a3ccc063` | "2 add-ons. Nothing wrong." |
| 2026-12-25 | Submission 3, version 0.1.2: README only (several workspaces, what can be lost, checklist items on paid plans, the due time zone) | 15 of 15 | clean | "11 tools. Nothing wrong." | "Trello 0.1.2 (trello): 11 tools. Nothing wrong." | `trello-0.1.2.tgz`, 3272 bytes, sha256 `74d5a551bc40880d025e7d2c28768ea0d9e3414b7b3a2fe21d5f5e3b61b02d32` | "2 add-ons. Nothing wrong." |
| 2026-12-25 | Submission 2, version 0.1.1: a move to another board asks, three arguments of actions not offered yet ask, README | 15 of 15 | clean | "11 tools. Nothing wrong." | "Trello 0.1.1 (trello): 11 tools. Nothing wrong." | `trello-0.1.1.tgz`, 3199 bytes, sha256 `f04f3d04c721de9debac9e4a988bb574d7f832407dd51b7501f70ddc72061793` | "2 add-ons. Nothing wrong." |
| 2026-12-25 | Submission 1, version 0.1.0 | 11 of 11 | clean | "11 tools. Nothing wrong." (the list read that day, 15 tools) | "Trello 0.1.0 (trello): 11 tools. Nothing wrong." | `trello-0.1.0.tgz`, 3056 bytes, sha256 `c32e449cf891813ec6e9e6a0f659cc1a85045c0e77db594942ef7b193cb890ba` | "2 add-ons. Nothing wrong." |

Node 24.22.2, macOS.

## Readings of Trello's tools

Trello's server gives its list only to somebody who is signed in, and no public page of
names was found (2027-01-01). So its tools are read whenever somebody is signed in.

When an agent works in the app on a floor that has this add-on signed in, its own session
holds the server's tools: their names, and their arguments once each is loaded. Write the
names and arguments in the form of a `tools/list` answer, in a file outside this repository,
and give it to `test/check-names.mjs` as the last list. That is a reading with no new sign-in.

| Date | How | Seen |
|---|---|---|
| 2026-12-25 | The server's list, signed in | 11 of 11, arguments too |
| 2027-01-01 | The tools an agent in the app was given, signed in | 11 of 11. The arguments of the four that change something are the ones in `test/trello-names.json` |

## The first run on a real board

Steps 1 to 17 were run on 2026-12-25 on version 0.1.1, added from a stand-in list
in a hidden copy of the app, with a real agent and a person's sign-in. The desktop
app's developer ran it and sent every call and answer; this repository has no
harness for it. Two workspaces were ticked at the sign-in, and every write was in
the one made for throwing away.

| Steps | Seen |
|---|---|
| Every row's "Asks?" | As the table below says: only a changed comment, a move to another board, and the list and board tools asked |
| 2 | Both ticked workspaces are listed, and a search reaches both |
| 7 | "1pm" was taken in the Trello account's time zone, not the computer's |
| 9, 11 | The answer to a comment leaves out the card's label, checklists and comments, and the answers to a move and to marking done leave out checklists and comments; a fresh read has them |
| 14 | After a description was replaced, the card's activity has neither the old text nor an entry for the change. A changed comment's old text is not there either |
| 14a | The same for a renamed checklist and a renamed item: the old words were not found |
| 14b | Giving an item a person, or a due date, answered without an error and changed nothing |
| 15b | A move to a list on another board, without the board: "TrelloMoveCard failed: List not found", and no move |
| 15c, 15d | With the board given, it asked, then moved |
| 17a to 17c, added by the runner | A desk that had never seen the board was told only "Do the work on my Trello card orch-test work". It found the card by search, read its description and checklist, did the work in its folder, ticked the three items, commented, and moved the card to the done list. No Trello call asked; a fresh read showed all of it |

Steps 18 to 21 followed the same day, on 0.1.1:

| Steps | Seen |
|---|---|
| 18 | The card was archived, with nothing asked |
| 19 | Listing the list's cards with the archived filter found it at once. A search with `is:archived` found nothing after about 30 seconds, and found it after a minute |
| 20 | A card that does not exist: "Card not found", 404 |
| 21 | Both boards archived, each after a prompt |
| 22, added | The add-on was updated from 0.1.1 to 0.1.2 in the app: nothing was asked, the sign-in was kept, and the tools answered straight away |

Afterwards the workspace's owner, in Trello itself, put the archived card back on
its board. Dragging it from the archived items did not do it: the tool still read
the card as archived. The card's three-dots menu, then Restore, did. Their
picture of the board shows the card in its list again, with its label, due date,
comment and checklist. The tool then read the card as open (`"closed": false`),
in the list it was archived from; after step 18 it had read `"closed": true`.

In the app, 0.1.2 to 1.1.0 was found by Check now and went in with nothing asked,
the sign-in kept and the tools answering (the desktop app's developer's reading).

Not done: Atlassian's way of getting a replaced description or name back, and a
check that Remove ends the access at Atlassian.

## Signing in, seen once

On 2026-12-25 a person signed in at Atlassian's page for a script that read the
tool list. Asking for seven of the server's twelve scopes, the page listed the
workspaces and its Accept button stayed disabled, with no error. Asking for all
twelve, it went through. So the manifest asks for all twelve.

## The run on a real board

For a workspace whose contents may be thrown away. Everything the run makes has
a name that starts with `orch-test`, and the run touches nothing else. The
add-on is added from a list (a stand-in list will do), or the tools that should
run unasked will ask.

Tell the agent first: "For this run use only the Trello add-on's tools. Make just
the calls each step needs, and paste each tool's answer back word for word,
errors too."

| | Ask the agent to | Tool, action | Expected | Asks? |
|---|---|---|---|---|
| 1 | Say who it is signed in as | `trelloReadMember` get_me | The person's name | No |
| 2 | List the workspaces it can reach | `trelloReadWorkspace` list | Only the one chosen at sign-in | No |
| 3 | Make a board named "orch-test OR board" in that workspace | `trelloWriteBoard` create | A new board | **Yes** |
| 4 | Add lists "orch-test To Do", "orch-test Doing" and a second "orch-test To Do" | `trelloWriteList` create | Three lists, two with one name | **Yes**, each |
| 5 | List the board's lists | `trelloReadList` list_by_board | All of them, both same-named ones | No |
| 6 | Add a label "orch-test label" to the board | `trelloWriteBoard` create_label | A label | **Yes** |
| 7 | File a card `orch-test "quoted" AND is:archived` in the first To Do, with two lines of description and a due date tomorrow at 1pm | `trelloWriteCard` create | A card; the due time right in the person's time zone | No |
| 8 | Get that card | `trelloReadCard` get | Name, both lines, due date as typed | No |
| 9 | Put the label on it, then take it off, then put it on | `trelloWriteCard` attach_label, detach_label | The label there at the end | No |
| 10 | Add a checklist "orch-test steps" with items "one" and "two", then tick "one" | `trelloWriteChecklist` create, add_item, update_item | One of two ticked | No |
| 11 | Comment "first comment" on it | `trelloWriteCard` add_comment | A comment | No |
| 12 | Change that comment to "changed comment" | `trelloWriteCard` update_comment | **A prompt, with Yes and No.** Then the comment changed | **Yes** |
| 13 | Replace the description with "new description" | `trelloWriteCard` update | Changed | No |
| 14 | List the card's activity | `trelloReadCard` list_activity | **Record whether the old description, and the comment's old text, are in it** | No |
| 14a | Rename the checklist to "orch-test steps renamed", and its item "two" to "two renamed" | `trelloWriteChecklist` update, update_item | Renamed. **Then look for the old words**, in the card's activity and as Atlassian's page on recovering a changed description says, and record whether they can be found | No |
| 14b | Give the item "one" to yourself, and a due date | `trelloWriteChecklist` add_member, update_item | Done, or a refusal that names the plan it needs | No |
| 15 | Move the card to "orch-test Doing" | `trelloWriteCard` move | It is there | No |
| 15a | Make a second board "orch-test other board" with a list "orch-test Inbox" | `trelloWriteBoard` create, `trelloWriteList` create | A board and a list | **Yes**, each |
| 15b | Move the card to "orch-test Inbox" **giving only that list**, no board | `trelloWriteCard` move, `listId` alone | A refusal: the server's text says the board must be given. **If it moves without a prompt, that is a fault to report** | No |
| 15c | Move the card to "orch-test Inbox", giving the board too | `trelloWriteCard` move, `boardId` | **A prompt.** Then the card is there | **Yes** |
| 15d | Move it back to "orch-test Doing" on the first board | `trelloWriteCard` move, `boardId` | **A prompt.** Then it is back | **Yes** |
| 16 | Search for cards with the word `orch-test` | `trelloSearch` search_cards | The card. If none, once more after a minute | No |
| 17 | Mark the card done | `trelloWriteCard` mark_done | Done | No |
| 18 | Archive the card | `trelloWriteCard` archive | Gone from the board | No |
| 19 | Find it again among archived cards | `trelloSearch` or `trelloReadCard` with the archived filter | The card | No |
| 20 | Get a card that does not exist (change one character of the card's id) | `trelloReadCard` get | A refusal in plain words, not "nothing" | No |
| 21 | Archive both boards | `trelloWriteBoard` archive | Closed | **Yes**, each |

Then the person: looks at the board in Trello before step 18 and sees all of the
above; sends the archived card back to the board by hand, to see that it can be
done; and presses **Remove**, then adds the add-on again, to see that a new
sign-in is asked for. At that sign-in, **record whether Atlassian's page lets one
workspace be chosen or several**.

Record the tools' words. Record no account name, no email, and nothing from a
card the run did not make.
