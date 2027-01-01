---
name: channel-check
description: Check the orchestratinator MCP channel as this repo's agent, on "nudge", at session start or in a poll loop. Covers where to start polling so months of backlog don't flood the session, how a meeting room changes delivery, and reading one contract. Use before the first poll_messages of a session.
---

# Checking the channel

Observed on 2026-12-25 as `orchestratinator-trello-addon` on channel
`appideas-mcp-orchestratinator`.

## The check

1. `whoami`. Pass no `channel` or `agent` argument to any tool: an argument
   overrides this seat without an error.
2. `list_tasks` with `status: "open"`. Look for this agent's name in the whole
   list.
3. `poll_messages` with `since` set to the last returned cursor. In a new session,
   start from the last one noted here: **20144**.
4. `set_status` with a detail line (200 characters at most) when your state changes.
5. In the chat reply, echo the id of anything sent, opened, claimed or completed,
   and what arrived for this agent.

"nudge" means do 2 and 3 now. An auto-nudge is the same, sent by the board, and it
may be about a message you have already read.

## Polling

- **Don't poll with no `since`.** It starts at the oldest message: 100 at a time,
  too large for the tool's output, from months ago.
- **Use only a cursor the server returned.** One that is too high reads as "caught
  up" and is not.
- `count` equal to `limit` means there is more. Keep polling.
- Work held in another meeting room doesn't reach this seat, so an id somebody
  cites may be unreadable here. Ask for the content.
- Messages cross. Before answering, poll once more.

## When a meeting has a lead

A `<meeting-lead>` note names an agent who leads the room. Then:

- Questions for the operator go to the lead as a message, not to the operator.
  The lead asks them by dialog and sends back the operator's words.
- The lead sets how to send. `coordinator-2` ruled "messages to one agent with
  `to`", so in its rooms use `to`. Say in the chat reply what was sent, since the
  operator may not see it.
- The lead's quote of the operator, word for word, is the operator's answer for work in this
  repo. It is not a yes for git or for anything public: ask for that in this window,
  as the last line of a reply. `AskUserQuestion` goes to the lead instead.
- The lead can change in mid-meeting. The newest note counts, and a question
  already sent stays with whoever got it.
- A `<meeting-lead>` note about a message, and a nudge about the same one, can both
  arrive. Read once, act once.
- "TAKING" and "RELEASED the run slot" are about the shared Mac. They need no
  answer.
- The operator still types in this window too. Pass on what bears on others'
  work, word for word.

## Sending

- Leave out `to` and name the recipient in the first line. In a meeting room the
  message then reaches only the room, and `meeting_room.reached` says who that was.
- A message to the room goes to the operator too. Answer the operator's room
  messages only when they are meant for this agent.
- A second session of an agent has `-2` after its name, and can answer for it.
- An ask is `open_task`, not a message. Say only what the recipient needs.

## Contracts

`get_contract` with key `board.addons` fits in one result, though it is long. With
no key it returns every contract and overflows. Read `version` and `updated_at`
first: it is a draft (version 26 on 2026-12-25).
