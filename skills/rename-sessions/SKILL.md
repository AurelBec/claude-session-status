---
name: rename-sessions
description: Batch-rename Claude desktop sessions to the status+type emoji convention from the "Session naming" section of ~/.claude/CLAUDE.md. Use when the user types /rename-sessions or asks to tidy, rename or clean up session titles.
---

# Batch-rename sessions

The convention (format, emoji lists) lives in `~/.claude/CLAUDE.md`, section
"Session naming". Read it first: it is the single source of truth, do not copy it here.
If that section is missing, tell the user to add `CONVENTION.md` from this plugin's repo.

## Steps

1. Load the tools with one ToolSearch call:
   `select:mcp__ccd_session_mgmt__list_sessions,mcp__ccd_session_mgmt__get_session,mcp__ccd_session_mgmt__set_session_title`
2. List sessions (`list_sessions`). Skip archived ones unless the user asks for them.
   If the user passes an argument (a project, "all", a number), stick to that scope.
3. For each session, work out:
   - the **status** from its state: running → 🔄, waiting on a result → ⏳,
     waiting on the user's answer → 💬, finished the request with nothing asked → ☑️,
     PR open → 🚀, approved / pushed / archived → ✅,
     failure or blocking error → ⚠️, idle for long with no clear end → 💤;
   - the **type** from the current title and, if vague, the start of the conversation
     (`get_session`);
   - a **short task** of 3 to 6 words, in the user's language.
   Skip sessions that already follow the format with the right status.
4. Show an `old title → new title` table and ask for confirmation before renaming anything.
5. Once approved, rename with `set_session_title`. Titles the user set by hand will ask
   them for approval in the app: warn them.
6. End with a summary: how many renamed, how many skipped, and any off-list emoji you invented.
