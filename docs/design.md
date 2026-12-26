# Trello add-on: design

Written 2026-12-25, before any code. "Read" means read that day on a public page
or in the server's public metadata, with nobody signed in.

**Since then** the server's tool list was read after a sign-in, and submission 1
was made from it. Where this page and `CLAUDE.md` or `addon/` differ, they are
right: all twelve scopes are asked, `trelloReadWorkspace` is named, and
`trelloWriteList` and `trelloWriteBoard` are named and ask every time.

## What a person asks an agent to do

The same as with the Jira add-on, in Trello's words:

- **Find work.** "What is on the board Website, in To Do?" "Which cards are mine?"
- **Read a card and do what it says.** Its description, checklists, comments,
  labels, members, due date and links.
- **File a card.** "Add a card to To Do for the login failure."
- **Comment.** "Say on that card that the fix is in."
- **Edit a card.** Its name, description, labels, members, due date; tick a
  checklist item.
- **Move a card.** "Move it to In Review." A list is the workflow.

Not in the first version: the Inbox, the Planner, making or changing boards and
workspaces, uploading files.

## How a person signs in

**By signing in, with nothing to type** (`server.type` `"remote"`). Trello has a
server of its own for AI agents, `https://mcp.trello.com/v1`, run by Atlassian.
The add-on is a manifest, an icon and a README, with no program.

| What the app needs | Read |
|---|---|
| A 401 that names the resource's metadata | Yes |
| An authorization server | `auth.atlassian.com` |
| A program can register itself, with no secret | A registration address is given, and `none` is among the token methods |
| PKCE with S256 | Yes |
| A return address on `127.0.0.1` | Not stated. Jira's sign-in, at the same authorization server, takes one |

`sites` would be `trello.com` and `atlassian.com`. Atlassian's pages say a person
picks one Trello workspace when they accept, and that Trello is not on
Atlassian's other server (the one Jira uses).

**Scopes**, the fewest that do the above: `offline_access`, `read:me`,
`read:account`, `read:board:trello`, `write:board:trello`,
`read:organization:trello`, `read:member:trello`. Left out:
`write:organization:trello` and the Inbox and Planner pairs. Whether sign-in
works without `read:me` and `read:account` is to be tried.

If the sign-in fails in the app, the fallback is a connector on Trello's REST
API, with a key and a token to paste. Nothing of it is designed.

## Tools

Names read in Atlassian's public repository for the server. The server's own
list, with each tool's arguments, needs a sign-in and has not been read.

| For | Tools |
|---|---|
| Who am I | `trelloReadMember` |
| Finding and reading | `trelloSearch`, `trelloReadBoard`, `trelloReadList`, `trelloReadCard`, `trelloReadChecklist` |
| Changing | `trelloWriteCard`, `trelloWriteChecklist` |
| To decide once the list is read | `trelloWriteList`, `trelloWriteBoard` |
| Left out | `trelloReadInbox`, `trelloWriteInbox`, `trelloReadPlanner`, `trelloWritePlanner` |

## What runs without asking

The rule: reads and everyday writes don't ask; what can't be undone, and
archiving, ask.

- **The reading tools** all run without asking.
- **Nothing on the server deletes** (Atlassian's support page: an assistant "can
  archive boards, cards and lists, but cannot permanently delete them").
- **The open problem.** Each tool takes an argument `action` that chooses what it
  does: create, update, archive and so on. `unless` sees which arguments a call
  gives and not their values, and every call gives `action`. So the manifest
  cannot say "`trelloWriteCard` asks when it archives". The ways out, to choose
  between once the arguments are read:
  1. An action that should ask may take an argument no everyday action takes
     (a flag such as `closed`). Then `unless` names it.
  2. If not, either the whole tool asks, or the whole tool runs unasked and the
     README says an agent can archive a card, which a person can send back to
     the board.
  3. Or the format gains a way to ask by an argument's value. That is the
     app's to decide.
- **Comments.** Whether an agent can change or remove a comment, and whether
  Trello keeps the old text, is to be read and then seen on a real board.
- **Lists that are replaced whole** (labels, members): to be read. If a call
  sends the whole list, the README says an agent can drop entries.

## What the README will say

Which tools run without asking and what still asks; that text other people write
on cards reaches the agents; that people invited to a floor use Trello as the
person who signed in; that Atlassian can change the tools without a new version;
that one sign-in is one workspace; that it is not made or endorsed by Atlassian.

## Tests

- The manifest held to a file of names and a written decision for every argument
  of every tool that changes something, as the Jira add-on does.
- The list's own `validate`, `pack` and `check`.
- A run on a real board made for it, by a person, with steps that can be typed
  as written. Passing the first two says nothing about the third.

## Settled

License MIT, author "APP(ideas)", name "Trello", an icon of our own, tools only.
Version 0.1.0 for the first submission and 1.0.0 on the list.

## Open

1. The server's tool list and arguments (needs a sign-in).
2. The `action` problem above.
3. Whether a company's administrator must allow the connection first, as for Jira.
4. Two of Atlassian's pages disagree on one workspace or several.
