# AI chat history

Tool: **Claude Code** (Anthropic, model Claude Opus 5.5), Code tab of the Claude desktop app.

Both folders are the tool's own "Export transcript" output, unzipped and otherwise unchanged:

| Folder | Session |
|---|---|
| `session-1-build-claude-code/` | The main session: reading the brief, building the backend and frontend test-first, screenshots, README, single-colour theme |
| `session-2-fork-claude-code/` | A fork of that session used to move the project into its own folder, push it to GitHub and package the deliverable. It repeats session 1's history up to the fork point |

`transcript.jsonl` holds the conversation, one JSON event per line. `tool-results/` holds the screenshots the browser tool returned during the session.

**Redaction:** the only change is that two personal email addresses were replaced with `[REDACTED_EMAIL]`, as the brief allows. Nothing was summarised or reworded.
