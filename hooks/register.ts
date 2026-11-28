import type { Register } from 'claude-code'

// Statuses from the session naming convention (first emoji of the title).
//   🔄 working: a turn is running
//   ⏳ waiting on a result: background task, started session, scheduled wakeup
//   💬 waiting on you: Claude asked a question at the end of its turn, or you interrupted it
//   ☑️ delivered: Claude finished what you asked, nothing asked of you, not closed yet
//   ✅ closed: you approved, or it is committed / pushed (set by Claude)
//   🚀 💤 PR open, paused (set by Claude)
//   ⚠️ failure or blocking error (set by Claude, or here when a turn dies on an error)
//   ✔️ 📬 ❌: legacy statuses, still recognised so they get replaced
const STATUSES = ['🔄', '⏳', '☑️', '🚀', '✅', '💤', '⚠️', '✔️', '📬', '❌', '💬'] as const
type Status = (typeof STATUSES)[number]

const GET = 'mcp__ccd_session_mgmt__get_session'
const SET = 'mcp__ccd_session_mgmt__set_session_title'
const LIST = 'mcp__ccd_session_mgmt__list_sessions'
const WRAP_UP = 'mcp__ccd_turn__wrap_up'

// Did the current turn end on a question for the user?
let askedThisTurn = false

async function callJson($: any, input: Record<string, unknown>): Promise<any> {
  const r = await $.tool.call(input)
  if (r.deny !== undefined || r.isError) return undefined
  try {
    return JSON.parse(r.text ?? '')
  } catch {
    return undefined
  }
}

// Replaces the leading status with `to` (or what `to()` returns),
// only if the current status is in `from`. A title without a status is left alone.
async function swap(
  $: any,
  from: readonly Status[],
  to: Status | ((selfId: string) => Promise<Status>),
): Promise<void> {
  try {
    const self = await callJson($, { tool: GET, session_id: 'self' })
    const title: string | undefined = self?.title
    if (!title) return
    const current = STATUSES.find(s => title.startsWith(s))
    if (!current || !from.includes(current)) return
    const next = typeof to === 'function' ? await to(self.sessionId) : to
    if (next === current) return
    await $.tool.call({ tool: SET, session_id: 'self', title: next + title.slice(current.length) })
  } catch {
    // Never blocking: at worst the title keeps its old status.
  }
}

// Is a session started from this one (start_session) still running?
async function hasRunningChild($: any, selfId: string): Promise<boolean> {
  const rows = await callJson($, { tool: LIST, linked: true })
  return Array.isArray(rows) && rows.some((r: any) => r.startedBy === selfId && r.isRunning)
}

export const register: Register = on => {
  // Start of a main-thread turn: the session is working.
  // 🚀 (PR open) stays as is; Claude changes it itself.
  on('turn.start', async ($, e, next) => {
    const started = await next(e)
    if (!e.agentId) {
      askedThisTurn = false
      await swap($, ['⏳', '☑️', '✅', '💤', '⚠️', '✔️', '📬', '❌', '💬'], '🔄')
    }
    return started
  })

  // The app's "next step" box: a question in it means Claude is waiting for your decision.
  on('tool.call', { tool: WRAP_UP }, async ($, e: any, next) => {
    if (typeof e.ask === 'string' && e.ask.trim() !== '') askedThisTurn = true
    return next(e)
  })

  // Normal end of turn. If Claude did not set a final status (✅ 🚀 💤 ⚠️):
  // 💬 if it waits on you, ⏳ if it waits on a result, ☑️ otherwise.
  on('classic.Stop', async ($, e, next) => {
    const done = await next(e)
    const pending = (e.background_tasks?.length ?? 0) > 0 || (e.session_crons?.length ?? 0) > 0
    await swap($, ['🔄'], async selfId =>
      askedThisTurn ? '💬' : pending || (await hasRunningChild($, selfId)) ? '⏳' : '☑️',
    )
    return done
  })

  // Turn interrupted or died on an error: Stop does not fire, so decide here.
  on('turn.complete', async ($, e, next) => {
    const done = await next(e)
    if (!e.agentId && e.reason !== 'answer') {
      await swap($, ['🔄'], e.reason === 'aborted' ? '💬' : '⚠️')
    }
    return done
  })
}
