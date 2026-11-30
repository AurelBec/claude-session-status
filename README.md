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
| `hooks/register.ts` | Plugin hooks that swap the status emoji automatically: 🔄 when a turn starts; 💬 while Claude asks you a question mid-turn; at the end 💬 (Claude asked you something in the end-of-turn box), ⏳ (Claude started background work this turn, or a child session is still running) or ☑️ (delivered); 💬 if you interrupt, ⚠️ if the turn dies on an error. ✅ 🚀 💤 are left to Claude. If Claude forgot to name the session, the title gets `<status>🆕` in front at the end of the turn. |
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
- ⏳ covers background work started during the turn (a background Bash command, a background
  agent, Monitor, Workflow, CronCreate, ScheduleWakeup) and child sessions still running. On a
  personal machine the Stop event also reports work started in an earlier turn and still running.
  When the work ends, its notification starts a new turn, which settles again.
- Machines with managed settings (Team and Enterprise organizations) run the built-in
  `cc-plugin-sec-default` plugin, which keeps `classic.*` (Stop) and `prompt.*` events away from
  the plugins you install. There, ⏳ comes from the tool calls alone: work started in an earlier
  turn and still running when you send a new message is not seen, and that turn ends on ☑️.
  That is also why the naming rules live in `~/.claude/CLAUDE.md` rather than in the plugin.

## License

MIT
