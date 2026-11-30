# claude-session-status

Readable session titles for the **Claude desktop app (Code tab)**: a status emoji that updates
itself, a type emoji, and a short task.

```
🔄🐛 crash when a fight starts      ← Claude is working
💬✨ friend list redesign           ← waiting for your answer
☑️🔍 which auth library to use      ← done, waiting for your OK
✅🔧 CI cache setup                 ← approved / pushed
```

## What's inside

| Piece | What it does |
| --- | --- |
| `hooks/register.ts` | Plugin hooks that swap the status emoji automatically: 🔄 when a turn starts; at the end 💬 (Claude asked you something), ⏳ (background work or a child session still running) or ☑️ (delivered); 💬 if you interrupt, ⚠️ if the turn dies on an error. ✅ 🚀 💤 are left to Claude. If Claude forgot to name the session, the title gets `<status>🆕` in front at the end of the turn. |
| `skills/rename-sessions` | `/rename-sessions`: batch-rename existing sessions to the convention, with a preview table before anything changes. |
| `CONVENTION.md` | The naming rules Claude follows (format, emoji lists, when to rename). Goes in your `~/.claude/CLAUDE.md`. |

## Install

1. Add the marketplace and install the plugin:

   ```bash
   claude plugin marketplace add AurelBec/claude-session-status
   claude plugin install session-status@claude-session-status
   ```

   Or inside a session: `/plugin marketplace add AurelBec/claude-session-status`, then
   `/plugin install session-status@claude-session-status`.

2. Append the naming rules to your global instructions:

   ```bash
   curl -fsSL https://raw.githubusercontent.com/AurelBec/claude-session-status/main/CONVENTION.md >> ~/.claude/CLAUDE.md
   ```

   Edit the type list to taste (add your own emoji).

3. Restart the desktop app (or open a new session). Run `/rename-sessions` to tidy existing sessions.

### Auto-update

Third-party marketplaces don't auto-update by default. To turn it on, add this to
`~/.claude/settings.json`:

```json
"extraKnownMarketplaces": {
  "claude-session-status": {
    "source": { "source": "github", "repo": "AurelBec/claude-session-status" },
    "autoUpdate": true
  }
}
```

## Where it works

Only in the **Code tab of the Claude desktop app**: it relies on the app's session tools and on
Claude Code plugin hooks. It does nothing in claude.ai chat or in the plain terminal CLI (no session titles there).

## Notes

- A question Claude asks only in prose (not in the end-of-turn box) gives ☑️ instead of 💬.
  The convention tells Claude to use the box.
- A title without a leading status emoji is never touched.

## License

MIT
