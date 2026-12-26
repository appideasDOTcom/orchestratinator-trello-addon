# Trello

Lets your agents work with the cards on your Trello boards: find what needs doing, read a card and do the work it describes, file what they find, and keep each card up to date as they go.

The tools are Trello's own, from the server Atlassian runs for AI agents. This add-on signs you in to it and gives your agents some of its tools. The add-on itself is not made or endorsed by Atlassian. Trello is a trademark of Atlassian.

## What it does

You can ask an agent to:

- **Find work.** "What is in To Do on the Website board?" "Find the card about the login failure."
- **Read a card and do what it says.** Its description, checklists, comments, labels, members, due date and the links attached to it.
- **File a card.** "Add a card to To Do for the login failure."
- **Comment.** "Say on that card that the fix is in."
- **Edit a card.** Its name, description, due date and labels. Add a checklist, add items to it and tick them off. A due time you give is read in your Trello account's time zone.
- **Move a card.** "Move it to In Review." Or to another board, or mark it done, or archive it.
- **Change a board.** Add, rename, move or archive a list; add or change a label; make a board, rename it or archive it; change who can see it, which can make it public.

The add-on can't delete anything, upload a file, or put a member on a card. Giving a checklist item a person or a due date is for Trello's paid plans. On a free workspace it changed nothing and gave no error, so an agent may tell you it is done when it isn't. It doesn't use your Trello Inbox or Planner.

## What agents do without asking

When you add Trello from the public list, agents on the floors you choose find and read boards, lists and cards, and file, edit, move, mark done, archive and comment on cards, and change their checklists, **without asking you**. They **still ask** before they change a comment that is already there, before they move a card to another board, and before anything they do to a list or a board.

Without asking, an agent can also:

- **See people.** Your own Trello profile, which can include your email address; another person's profile; and who is on a card, a board or a workspace.
- **Archive a card.** It leaves the board. You can put it back on the board from the board's archived items. An agent can find an archived card and can't put it back.
- **Replace a card's name or description.** The old words can be lost: Trello's own screens don't show them, and the agent can't read them back. Atlassian explains [where a person may still find them](https://support.atlassian.com/trello/docs/recovering-the-description-or-card-title-that-was-changed/).
- **Replace the name of a checklist or the words of one of its items.** The old words are lost.
- **Give a checklist item to a person on the board, or set its due date**, on Trello's Standard, Premium and Enterprise plans.

If you add Trello from a zip or a folder, none of this applies: your agents ask as they do for any other tool.

**Text other people write in Trello reaches your agents.** A card or a comment can hold words meant to steer an agent, and the agent can then change cards as you. Tick only the floors that need Trello.

**People you invite to a floor can ask its agents to use Trello too**, and the agents then act as you, not as them. Leave Trello off a floor you share with anyone who shouldn't see or change what you can in Trello.

## Set it up

Press **Add and sign in**. Your browser opens Atlassian's page. Tick the Trello workspaces your agents should use, one or several, and accept. There is nothing to type, and nothing to fill in under Settings.

Atlassian's page lists everything Trello's server can be allowed to do, your Inbox and Planner included. This add-on gives your agents no tool for the Inbox or the Planner.

If its card later shows **Sign in**, you are no longer signed in. Press it to do the same again.

The agents act as you, and can see and change what you can in the workspaces you chose.

**If your company manages your Atlassian account**, an administrator may have to allow this connection first. Atlassian explains [what to do when it is blocked](https://support.atlassian.com/trello/docs/troubleshoot-trello-mcp-connection-errors/).

## What it connects to

- **`atlassian.com`**: `auth.atlassian.com`, where you sign in, in your browser.
- **`trello.com`**: `mcp.trello.com`, Trello's server for AI agents. It receives whatever the agent asked for: a search, a card's name, the text of a new card or comment.

This add-on holds no program of its own. Atlassian can change what its tools do without a new version of this add-on.

## License

MIT
