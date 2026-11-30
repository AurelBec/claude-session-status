import type { Register } from 'claude-code'

// Statuses of the naming convention (first emoji of the title).
// Hooks set 🔄 ⏳ 💬 ☑️ and ⚠️ on an error; Claude sets ✅ 🚀 💤 ⚠️ itself.
// ✔️ 📬 ❌ are legacy statuses, still recognised so they get replaced.
const STATUSES = ['🔄', '⏳', '☑️', '🚀', '✅', '💤', '⚠️', '✔️', '📬', '❌', '💬'] as const
type Status = (typeof STATUSES)[number]

const GET = 'mcp__ccd_session_mgmt__get_session'
const SET = 'mcp__ccd_session_mgmt__set_session_title'
const LIST = 'mcp__ccd_session_mgmt__list_sessions'
const WRAP_UP = 'mcp__ccd_turn__wrap_up'

// Tools whose call leaves work running after the turn: its notification or wakeup
// starts a later turn, which settles the status again. Detected at launch, because on a
// managed machine (Team / Enterprise) the built-in sec-default plugin keeps classic.*
// events such as Stop, and their background_tasks list, away from plugins. Where Stop
// does reach us, its list also covers work started in an earlier turn.
function launchesBackgroundWork(tool: string, input: any, result: any): boolean {
  if (!result || typeof result !== 'object') return false
  switch (tool) {
    case 'Bash':
      return Boolean(result.backgroundTaskId)
    case 'Agent':
      return result.status === 'async_launched'
    case 'Monitor':
    case 'Workflow':
    case 'CronCreate':
      return true
    case 'ScheduleWakeup':
      return !result.stopped
    default:
      return false
  }
}

// Per main-loop turn: did Claude end on a question, did it leave work running?
let askedThisTurn = false
let launchedThisTurn = false
// Did Stop (when it reaches us) report background work or crons still pending?
let stopPending = false


async function callJson($: any, input: Record<string, unknown>): Promise<any> {
  const r = await $.tool.call(input)
  if (r.deny !== undefined || r.isError) return undefined
  try {
    return JSON.parse(r.text ?? '')
  } catch {
    return undefined
  }
}

// Replaces the leading status with `to` (or what `to()` returns), only if the current
// status is in `from`. A title without a status is left alone, unless `adopt` is set:
// then it gets the status and the temporary 🆕 type (Claude forgot to name the session).
async function swap(
  $: any,
  from: readonly Status[],
  to: Status | ((selfId: string) => Promise<Status>),
  adopt = false,
): Promise<void> {
  try {
    const self = await callJson($, { tool: GET, session_id: 'self' })
    const title: string | undefined = self?.title
    if (!title) return
    const current = STATUSES.find(s => title.startsWith(s))
    if (!current) {
      if (!adopt) return
      const next = typeof to === 'function' ? await to(self.sessionId) : to
      await $.tool.call({ tool: SET, session_id: 'self', title: `${next}🆕 ${title.trim()}` })
      return
    }
    if (!from.includes(current)) return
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
  // Start of a main-loop turn: the session is working. 🚀 stays; Claude changes it.
  on('turn.start', async ($, e, next) => {
    const started = await next(e)
    if (!e.agentId) {
      askedThisTurn = false
      launchedThisTurn = false
      stopPending = false
      await swap($, ['⏳', '☑️', '✅', '💤', '⚠️', '✔️', '📬', '❌', '💬'], '🔄')
    }
    return started
  })

  // The end-of-turn box: a question in it means Claude waits for the user's decision.
  on('tool.call', { tool: WRAP_UP }, async ($, e: any, next) => {
    if (!e.agentId && typeof e.ask === 'string' && e.ask.trim() !== '') askedThisTurn = true
    return next(e)
  })

  // A question mid-turn: 💬 while it is open, back to 🔄 once answered.
  on('tool.call', { tool: 'AskUserQuestion' }, async ($, e: any, next) => {
    if (e.agentId) return next(e)
    await swap($, ['🔄'], '💬')
    try {
      return await next(e)
    } finally {
      await swap($, ['💬'], '🔄')
    }
  })

  // Background work started this turn: the turn ends on ⏳.
  on('tool.call', async ($, e: any, next) => {
    const r: any = await next(e)
    try {
      if (!e.agentId && r?.deny === undefined && !r?.isError && launchesBackgroundWork(e.tool, e.input, r?.result)) {
        launchedThisTurn = true
      }
    } catch {
      // Never blocking.
    }
    return r
  })

  // Stop, where it reaches us (no sec-default plugin): the engine's own list of the
  // background work and crons still pending, earlier turns' included. Record only.
  on('classic.Stop', async ($, e, next) => {
    const done = await next(e)
    stopPending = (e.background_tasks?.length ?? 0) > 0 || (e.session_crons?.length ?? 0) > 0
    return done
  })

  // End of a main-loop turn, whatever its reason, unless Claude set a final status
  // (✅ 🚀 💤 ⚠️): 💬 if it waits on the user or was interrupted, ⚠️ on an error,
  // ⏳ if work it started is still running, ☑️ otherwise.
  on('turn.complete', async ($, e, next) => {
    const done = await next(e)
    if (!e.agentId) {
      await swap(
        $,
        ['🔄'],
        async selfId => {
          if (e.reason === 'aborted') return '💬'
          if (e.reason !== 'answer') return '⚠️'
          if (askedThisTurn) return '💬'
          return launchedThisTurn || stopPending || (await hasRunningChild($, selfId)) ? '⏳' : '☑️'
        },
        true,
      )
    }
    return done
  })
}
