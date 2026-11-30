## Session naming

In the desktop app, name each session with `set_session_title` (session_id `"self"`,
tool `mcp__ccd_session_mgmt__set_session_title`, load it with ToolSearch if deferred).

Format: `<status><type> <short task>`
- No project name: the app already groups sessions by project.
- `<short task>`: 3 to 6 words saying what we are doing.
- Example: `🔄🐛 crash when a fight starts`

When to rename:
- **First turn of every session, before any other action (even a question)**: load
  `set_session_title` via ToolSearch and name the session. Do not wait to understand the task
  fully: if the type is not clear yet, use the temporary type 🆕 (e.g. `🔄🆕 question about hooks`).
- Refine the name (type, task) as soon as the task is clear, and again when the scope changes.
- When the status becomes ✅ (I approve, or you just committed / pushed), 🚀 (PR open),
  💤 (paused) or ⚠️ (failure, or an error that blocks you): set it yourself before ending your turn.
Do not manage 🔄, ⏳, 💬 and ☑️: the `session-status` plugin sets 🔄 at the start of each turn,
then at the end 💬 (question asked in the end-of-turn box), ⏳ (work still running) or
☑️ (delivered, nothing asked of me), unless you set a final status.
When you need a decision from me, ask it in the `wrap_up` question: that is what the plugin reads to choose 💬.
Do not rename every turn if nothing changed.

Status (first emoji, it changes):
- 🔄 working
- ⏳ waiting on a result: script, background task, started session
- 💬 waiting on my answer: a question or decision for me
- ☑️ delivered: you finished what I asked, nothing asked of me, not yet approved
- ✅ closed: I approved, or it is committed / pushed
- 🚀 PR open, in review
- 💤 paused or abandoned
- ⚠️ failure, or an error that blocks you: needs my attention

Type / role (second emoji, it stays):
- 🎯 orchestrator, starts and follows other sessions
- 🐛 bug / debug
- ✨ new feature
- ♻️ refactor
- 🔍 exploration / question / research
- 📝 docs / writing
- 🎨 UI / design
- 🧪 tests
- 🔧 config / tooling / setup
- 🚢 release / deployment
- 👀 code review
- 🆕 temporary: type not known yet, replace it once the task is clear

Use only emoji from these two lists. If no type really fits, pick another one and tell me in
one line so I can decide whether to add it. A session started by an orchestrator takes its own
type: only the coordinating session wears 🎯.
