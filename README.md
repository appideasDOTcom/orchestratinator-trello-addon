# Trello add-on for Orchestratinator

An add-on that gives the agents on an [Orchestratinator](https://appideas.com/orchestratinator/) board tools for Trello: find and read cards, do the work a card describes, file cards, comment on them, edit them and move them.

It is not made or endorsed by Atlassian. Trello is a trademark of Atlassian.

## What is here

| Path | What it is |
|---|---|
| `addon/` | The add-on: a manifest, an icon, a license and the README people read. It has no program. People sign in at Atlassian, and their agents get Trello's own tools |
| `test/` | The tests of the manifest and the README's promises, with every tool and argument held to a written decision in `test/trello-names.json`; and tests of the two scripts |
| `scripts/` | `can-sign-in.mjs` says whether a service's MCP server can be signed in to. `make-submission.sh` packs the add-on with the add-ons list's tools |
| `docs/testing.md` | How to check a change, what each check shows, and what was seen on a real Trello board |
| `docs/qa-audit-2026-12-25.md` | An independent audit of 1.1.0: the figures, what was fixed for 1.1.1, and the known gaps |
| `docs/design.md` | The first design, before Trello's tools had been read |

## Check a change

You need [Node](https://nodejs.org) 24 or later.

```
npm install
npm test
npm run test:breakages
npm run lint
```

`npm run test:breakages` breaks a copy of the add-on and its scripts in one way at a time, and expects the tests to fail each time. `npm install` fetches the linter only. No test talks to Trello, and none needs an account. They hold the manifest to the names written down in `test/trello-names.json`, and try the scripts on a stand-in service on your computer; what the tools do is Trello's server, and `docs/testing.md` records what a run on a real board showed.

To check the folder as the public list does, use the tools of the [add-ons repository](https://github.com/appideasDOTcom/orchestratinator-add-ons).

## License

MIT. See `addon/LICENSE`.
