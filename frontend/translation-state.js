// Phase 307 (AITR-01/02/03): the pure, React-free logic for the ai-translation
// plugin's three contributions.
//
// Everything that can be decided without a browser lives here so
// `node --test translation-state.test.js` exercises the whole contract with
// injected host seams. The React components bind these controllers to the host
// `api`/`requestScope`/draft handlers; no provider or client singleton is ever
// created here.
//
// The plugin API routes are RELATIVE to the host `api` baseURL ('/api/v1/'): an
// absolute '/api/v1/plugins/...' path would double the prefix and 404.

export const PLUGIN_PREFIX = 'plugins/ai-translation'

// --- data (field/schema) surface ---------------------------------------------
export const PANEL_STATUS_PATH = `${PLUGIN_PREFIX}/data/status`
export const PANEL_SUGGESTIONS_PATH = `${PLUGIN_PREFIX}/data/suggestions`
export const PANEL_GENERATE_PATH = `${PLUGIN_PREFIX}/data/generate`
export const PANEL_APPLY_PATH = `${PLUGIN_PREFIX}/data/apply`
export const RUNS_PATH = `${PLUGIN_PREFIX}/data/runs`
export function dataDiscardPath(suggestionId) {
  return `${PLUGIN_PREFIX}/data/suggestions/${suggestionId}`
}

// --- UI (admin) surface -------------------------------------------------------
export const UI_STATUS_PATH = `${PLUGIN_PREFIX}/ui/status`
export const UI_CANDIDATES_PATH = `${PLUGIN_PREFIX}/ui/candidates`
export const UI_SUGGESTIONS_PATH = `${PLUGIN_PREFIX}/ui/suggestions`
export const UI_RUNS_PATH = `${PLUGIN_PREFIX}/ui/runs`
export const UI_APPLY_PATH = `${PLUGIN_PREFIX}/ui/apply`
export function uiDiscardPath(suggestionId) {
  return `${PLUGIN_PREFIX}/ui/suggestions/${suggestionId}`
}

// --- Core task start ----------------------------------------------------------
export const TASKS_PATH = '/tasks/'
export const SCHEMA_TASK_TYPE = 'ai-translation.schema-bulk'
export const UI_TASK_TYPE = 'ai-translation.ui-bulk'

// The client budget sits above the plugin's 50s cooperative server deadline so
// the bounded server answer is what the user sees.
export const GENERATE_TIMEOUT_MS = 55000
export const RUN_POLL_MS = 2000
// Five tolerated consecutive "no run" answers after a user start: the run row is
// created inside the worker (tasks.py `runs.begin()`), not by `POST /tasks`.
export const RUN_START_GRACE_POLLS = 5
// The selector steps shared by the schema check and both translation runs.
// The dropdown offers exactly these four values; the backend accepts the same
// list and rejects anything else.
export const RUN_LIMIT_OPTIONS = [100, 200, 500, 1000]
export const DEFAULT_RUN_LIMIT = 100

function normalizeRunLimit(value) {
  const limit = Number(value)
  return RUN_LIMIT_OPTIONS.includes(limit) ? limit : DEFAULT_RUN_LIMIT
}

// After two minutes in the queued state (or without an attempted-count change
// while running) the surface shows the worker/stall hint.
export const WORKER_HINT_MS = 120000

// --- typed error categories (fixed, plugin-owned copy; never raw provider text)
export const ERROR_CODES = [
  'timeout',
  'unreachable',
  'rate_limited',
  'not_configured',
  'permission',
  'input_rejected',
  'invalid_result',
  'already_running',
  'conflict',
  'unexpected',
]

const RETRYABLE_CODES = new Set([
  'timeout',
  'unreachable',
  'rate_limited',
  'input_rejected',
  'invalid_result',
  'unexpected',
])

export function retryAllowed(code) {
  return RETRYABLE_CODES.has(code)
}

// Fixed English copy per category; the plugin catalogs translate each key. A
// missing catalog entry still renders fixed, safe text (never raw server text).
export const ERROR_COPY = {
  timeout: {
    titleKey: 'error.timeout.title',
    title: 'AI service unavailable',
    bodyKey: 'error.timeout.body',
    body: 'The AI service could not be reached or did not answer in time. Nothing was changed. Try again in a moment.',
  },
  unreachable: {
    titleKey: 'error.unreachable.title',
    title: 'AI service unavailable',
    bodyKey: 'error.unreachable.body',
    body: 'The AI service could not be reached or did not answer in time. Nothing was changed. Try again in a moment.',
  },
  rate_limited: {
    titleKey: 'error.rate_limited.title',
    title: 'AI service unavailable',
    bodyKey: 'error.rate_limited.body',
    body: 'The AI service could not be reached or did not answer in time. Nothing was changed. Try again in a moment.',
  },
  not_configured: {
    titleKey: 'error.not_configured.title',
    title: 'AI translation is unavailable',
    bodyKey: 'error.not_configured.body',
    body: 'AI translation is not set up correctly. Ask an administrator to check the AI configuration. Manual translation still works.',
  },
  permission: {
    titleKey: 'error.permission.title',
    title: 'Permission required',
    bodyKey: 'error.permission.body',
    body: 'You no longer have permission for this AI translation. Manual translation still works. Ask an administrator for access.',
  },
  input_rejected: {
    titleKey: 'error.input_rejected.title',
    title: 'AI translation failed',
    bodyKey: 'error.input_rejected.body',
    body: 'The request stopped unexpectedly. Nothing was changed. Try again.',
  },
  invalid_result: {
    titleKey: 'error.invalid_result.title',
    title: 'AI translation failed',
    bodyKey: 'error.invalid_result.body',
    body: 'The request stopped unexpectedly. Nothing was changed. Try again.',
  },
  conflict: {
    titleKey: 'error.conflict.title',
    title: 'AI translation cannot start',
    bodyKey: 'error.conflict.body',
    body: 'The run was refused. If the plugin was just updated, an administrator has to restart the worker first. Nothing was changed.',
  },
  unexpected: {
    titleKey: 'error.unexpected.title',
    title: 'AI translation failed',
    bodyKey: 'error.unexpected.body',
    body: 'The request stopped unexpectedly. Nothing was changed. Try again.',
  },
}

// Map a typed request failure to one fixed visible category. Reads only the
// HTTP status and the plugin's fixed `detail.code` — never a message string. A
// 401 is handled globally by the host interceptor and returns null (render
// nothing); an aborted request is silence, not an error.
export function classifyTranslationError(error) {
  const status = error?.response?.status
  const code = error?.response?.data?.detail?.code

  if (status === 401) return null
  if (status === 403) return 'permission'
  if (status === 409) return code === 'already_running' ? 'already_running' : 'conflict'
  if (status === 429) return 'rate_limited'
  if (status === 503) return code === 'not_configured' ? 'not_configured' : 'unreachable'
  if (status === 504) return 'timeout'
  if (status === 502) return 'unreachable'
  if (status === 422) return code === 'input_rejected' ? 'input_rejected' : 'invalid_result'
  if (typeof status === 'number' && status >= 500) return 'unexpected'

  if (!error?.response) {
    if (error?.code === 'ECONNABORTED' || error?.code === 'ETIMEDOUT') return 'timeout'
    return 'unreachable'
  }
  return 'unexpected'
}

function isReference(value) {
  return (typeof value === 'string' && value.length > 0) || (typeof value === 'number' && Number.isFinite(value))
}

function pairKey(field, language) {
  return `${field}\u0000${language}`
}

// Map one authorized suggestion row (SuggestionView) to the neutral proposal the
// host accepts. An opaque suggestion id becomes the reference; an unusable row
// is dropped rather than delivered.
export function suggestionToProposal(row) {
  if (!row || typeof row !== 'object') return null
  const field = row.field
  const language = row.language_code
  const value = row.proposed_text
  const reference = row.suggestion_id
  if (typeof field !== 'string' || field === '') return null
  if (typeof language !== 'string' || language === '') return null
  if (typeof value !== 'string' || value === '') return null
  if (!isReference(reference)) return null
  return { field, language, value, reference }
}

// Deliver only proposals for the current eligible pairs (the host merges against
// the latest synchronous state too; this is the plugin-side narrowing).
export function proposalsForEligible(rows, eligible) {
  const allowed = new Set((Array.isArray(eligible) ? eligible : []).map((pair) => pairKey(pair.field, pair.language)))
  const proposals = []
  for (const row of Array.isArray(rows) ? rows : []) {
    const proposal = suggestionToProposal(row)
    if (!proposal) continue
    if (allowed.size > 0 && !allowed.has(pairKey(proposal.field, proposal.language))) continue
    proposals.push(proposal)
  }
  return proposals
}

// ---------------------------------------------------------------------------
// Panel controller (S1, D-01/D-02/D-04/D-07/D-10/D-15/D-16)
// ---------------------------------------------------------------------------

// The query parameters of a status read. Without an entity id the read would
// prove nothing (the endpoint requires both parameters), so callers skip the
// request instead of sending one that could only answer 422.
export function statusParamsFor(entityType, entityId) {
  if (entityId === undefined || entityId === null || entityId === '') return null
  if (typeof entityType !== 'string' || entityType === '') return null
  return { translation_type: entityType, entity_id: entityId }
}

// A side-effect-free presence predicate: one authorized GET decides whether the
// contribution has anything to deliver (a configured LLM or existing open
// suggestions). It NEVER delivers a draft; the mounted component does that.
export async function panelIsPresent({ api, entityType, entityId } = {}) {
  const params = statusParamsFor(entityType, entityId)
  if (!params) return false
  try {
    const response = await api.get(PANEL_STATUS_PATH, { params })
    const data = response?.data ?? {}
    if (data.available === true) return true
    return typeof data.open_count === 'number' && data.open_count > 0
  } catch {
    return false
  }
}

export function createPanelTranslationController({
  api,
  requestScope,
  entityType,
  entityId,
  sessionId,
  scopeRevision,
  registerDraftHandlers,
  acceptDraft,
  getEligiblePairs,
  getSession,
  getRequestScope,
  onEvent,
} = {}) {
  let active = null

  function isPending() {
    return active !== null
  }

  function currentEligible() {
    if (typeof getEligiblePairs !== 'function') return []
    const pairs = getEligiblePairs()
    return Array.isArray(pairs) ? pairs : []
  }

  // The host replaces the panel draft session after mount (a fresh session per
  // entity/reopen), so the identity captured at construction is stale by the
  // time a proposal is delivered. Resolve it at call time through `getSession`
  // and fall back to the constructor values for callers that pass none.
  function currentSession() {
    if (typeof getSession === 'function') {
      const value = getSession()
      if (value && typeof value === 'object') return value
    }
    return { sessionId, scopeRevision }
  }

  // The host swaps its request scope after mount too, so resolve it at call
  // time. The panel host contract is `{ isCurrent(), signal }`; the attempt
  // facade (`beginAttempt()`) is optional and honoured when present.
  function currentRequestScope() {
    if (typeof getRequestScope === 'function') {
      const value = getRequestScope()
      if (value && typeof value === 'object') return value
    }
    return requestScope
  }

  function deliver(rows, eligible) {
    const proposals = proposalsForEligible(rows, eligible)
    if (proposals.length === 0 || typeof acceptDraft !== 'function') {
      return { applied: [], skipped: [], rejected: [] }
    }
    const { sessionId: liveSessionId, scopeRevision: liveScopeRevision } = currentSession()
    return acceptDraft({
      sessionId: liveSessionId,
      scopeRevision: liveScopeRevision,
      proposals,
    })
  }

  // Mount-time reload: deliver existing open suggestions for this entity. Works
  // with `available === false`; loading is silent and moves no focus.
  async function loadExistingSuggestions() {
    const params = statusParamsFor(entityType, entityId)
    if (!params) return { applied: [], skipped: [], rejected: [] }
    try {
      const response = await api.get(PANEL_SUGGESTIONS_PATH, { params })
      return deliver(response?.data, currentEligible())
    } catch (error) {
      // A reload failure is silent; it is never surfaced as a generation error.
      classifyTranslationError(error)
      return { applied: [], skipped: [], rejected: [] }
    }
  }

  // One deliberate click sends exactly one request for the currently eligible
  // pairs. A second click while one is in flight is refused synchronously.
  async function generate() {
    if (isPending()) return { ok: false, reason: 'pending' }

    const eligible = currentEligible()
    if (eligible.length === 0) return { ok: false, reason: 'no_eligible' }

    const scope = currentRequestScope()
    const hasAttemptFacade = typeof scope?.beginAttempt === 'function'
    const hasScopeGuard = typeof scope?.isCurrent === 'function'
    if (!hasAttemptFacade && !hasScopeGuard) {
      return { ok: false, reason: 'invalid' }
    }

    const attempt = hasAttemptFacade
      ? scope.beginAttempt()
      : { signal: scope.signal, isCurrent: () => scope.isCurrent() }
    if (!attempt || typeof attempt.isCurrent !== 'function') {
      return { ok: false, reason: 'invalid' }
    }
    active = attempt

    let response
    try {
      response = await api.post(
        PANEL_GENERATE_PATH,
        { translation_type: entityType, entity_id: entityId },
        { signal: attempt?.signal, timeout: GENERATE_TIMEOUT_MS, skipRateLimitRetry: true },
      )
    } catch (error) {
      if (active === attempt) active = null
      if (attempt?.signal?.aborted) return { ok: false, reason: 'aborted' }
      const code = classifyTranslationError(error)
      if (code === null) return { ok: false, reason: 'ignored' }
      if (typeof attempt?.isCurrent !== 'function' || !attempt.isCurrent()) {
        return { ok: false, reason: 'stale' }
      }
      if (typeof onEvent === 'function') onEvent({ type: 'error', code })
      return { ok: false, reason: 'error', code }
    }

    if (active === attempt) active = null
    if (typeof attempt?.isCurrent !== 'function' || !attempt.isCurrent()) {
      return { ok: false, reason: 'stale' }
    }

    const result = deliver(response?.data, eligible)
    if (typeof onEvent === 'function') onEvent({ type: 'generated', result })
    return { ok: true, result }
  }

  // Register the protected commit/discard handlers once per mount. The edited
  // value keeps the server-side `fill_missing` mode; the actor is never sent.
  function registerHandlers() {
    if (typeof registerDraftHandlers !== 'function') return () => {}
    return registerDraftHandlers({
      commitDraft: async ({ reference, value }) => {
        try {
          const response = await api.post(
            PANEL_APPLY_PATH,
            { items: [{ suggestion_id: reference, value }] },
            {
              params: { translation_type: entityType, entity_id: entityId },
              skipRateLimitRetry: true,
            },
          )
          const data = response?.data ?? {}
          const rows = Array.isArray(data.results) ? data.results : []
          const match = rows.find((row) => String(row.suggestion_id) === String(reference))
          if (match && (match.status === 'written' || match.status === 'skipped' || match.status === 'invalid')) {
            return { status: match.status, reason: match.reason ?? null }
          }
          if (data.written > 0) return { status: 'written' }
          if (data.skipped > 0) return { status: 'skipped' }
          return { status: 'invalid' }
        } catch {
          return { status: 'invalid' }
        }
      },
      discardDraft: async ({ reference }) => {
        try {
          await api.delete(dataDiscardPath(reference), {
            params: { translation_type: entityType, entity_id: entityId },
          })
          return true
        } catch {
          return false
        }
      },
    })
  }

  return { isPending, generate, loadExistingSuggestions, registerHandlers, currentEligible }
}

// ---------------------------------------------------------------------------
// Schema run status + start (S2, D-02/D-05/D-07/D-09..D-12)
// ---------------------------------------------------------------------------

// A scope-free availability read so the schema section can hide its generation
// controls fail-closed without a translation scope.
export const SCHEMA_AVAILABILITY_PATH = `${PLUGIN_PREFIX}/data/availability`
export const SCHEMA_OPEN_COUNT_PATH = `${PLUGIN_PREFIX}/data/open-count`
export const SCHEMA_SUGGESTIONS_PATH = `${PLUGIN_PREFIX}/data/schema-suggestions`
export const SCHEMA_CANDIDATES_PATH = `${PLUGIN_PREFIX}/data/schema-candidates`

// The six schema translation kinds in canonical order (mirrors the Core page
// noun order and the start parameter enum).
export const SCHEMA_TRANSLATION_TYPES = [
  'object_type',
  'object_type_attribute',
  'select_option',
  'object_value',
  'status',
  'reference_type',
]

// Canonical kind list of a selection: known kinds only, R1 order, no duplicates.
export function normalizeTranslationTypes(value) {
  if (!Array.isArray(value)) return []
  const chosen = new Set(value)
  return SCHEMA_TRANSLATION_TYPES.filter((kind) => chosen.has(kind))
}

// Sum the server's per-kind rows over the SELECTED kinds only; `requestable` is
// what a run would actually ask the model for (missing minus waiting). When the
// check stopped at its bound, the sums are honest lower bounds.
export function summarizeSchemaCandidates(items, selected, truncated = false) {
  if (!Array.isArray(items)) return null
  const kinds = new Set(normalizeTranslationTypes(selected))
  let missing = 0
  let waiting = 0
  for (const item of items) {
    if (!item || !kinds.has(item.translation_type)) continue
    missing += toCount(item.missing)
    waiting += toCount(item.waiting)
  }
  return {
    missing,
    waiting,
    requestable: Math.max(0, missing - waiting),
    truncated: truncated === true,
  }
}

// The presentation decision for the result line: the exact number, the empty
// answer, or an honest lower bound after a truncated check.
export function schemaMissingDisplay(summary) {
  if (!summary || typeof summary !== 'object') return null
  const count = toCount(summary.missing)
  if (summary.truncated === true) return { key: 'schema.missing.at_least', count }
  if (count === 0) return { key: 'schema.missing.none', count: 0 }
  return { key: count === 1 ? 'schema.missing.one' : 'schema.missing.other', count }
}

// Why the start button is blocked for the current selection, or null when a run
// may start. A failed or stale count (summary null) never blocks: the run is
// the gate.
export function schemaStartBlock({ selected, summary } = {}) {
  if (normalizeTranslationTypes(selected).length === 0) return 'none_selected'
  if (summary && summary.requestable === 0) return 'nothing_missing'
  return null
}

// The query of the on-demand check. `translation_types` is a REPEATED query key
// (`?translation_types=status&translation_types=object_value`): FastAPI does
// not read the bracketed array form an unconfigured Axios serializer would
// emit. A URLSearchParams instance passes through Axios unchanged, and this
// module stays import-free so `node --test` can load it.
export function schemaCandidatesQuery({ schemaId, limit, translationTypes } = {}) {
  const params = new URLSearchParams()
  if (schemaId !== undefined && schemaId !== null && schemaId !== '') {
    params.set('schema_id', String(schemaId))
  }
  params.set('limit', String(normalizeRunLimit(limit)))
  for (const kind of normalizeTranslationTypes(translationTypes)) {
    params.append('translation_types', kind)
  }
  return params
}

// One in-flight entry per (schema, limit, sorted selection): a double click or
// a second caller with the same question shares the running request. The entry
// is removed when the request settles, so a later click asks the server again;
// there is no result cache.
const schemaCandidatesInflight = new Map()

function schemaCandidatesKey(schemaId, limit, translationTypes) {
  if (schemaId === undefined || schemaId === null || schemaId === '') return null
  const selection = [...normalizeTranslationTypes(translationTypes)].sort().join(',')
  return `${schemaId}|${normalizeRunLimit(limit)}|${selection}`
}

// The on-demand count for one schema view. A rejected read is a soft failure:
// the caller keeps the start button usable and shows the short failure line.
export async function loadSchemaCandidates({
  api,
  schemaId,
  limit,
  translationTypes,
} = {}) {
  const appliedLimit = normalizeRunLimit(limit)
  const key = schemaCandidatesKey(schemaId, appliedLimit, translationTypes)
  if (key !== null && schemaCandidatesInflight.has(key)) {
    return schemaCandidatesInflight.get(key)
  }
  const request = (async () => {
    try {
      const response = await api.get(SCHEMA_CANDIDATES_PATH, {
        params: schemaCandidatesQuery({ schemaId, limit: appliedLimit, translationTypes }),
      })
      const data = response?.data ?? {}
      const items = data.items
      return {
        ok: true,
        items: Array.isArray(items) ? items : [],
        truncated: data.truncated === true,
        limit: RUN_LIMIT_OPTIONS.includes(Number(data.limit))
          ? Number(data.limit)
          : appliedLimit,
      }
    } catch {
      return { ok: false, items: null, truncated: false, limit: appliedLimit }
    } finally {
      if (key !== null) schemaCandidatesInflight.delete(key)
    }
  })()
  if (key !== null) schemaCandidatesInflight.set(key, request)
  return request
}

const TERMINAL_OUTCOMES = new Set(['finished', 'partial', 'provider_stop', 'cancelled', 'failed'])

export function isTerminalOutcome(outcome) {
  return TERMINAL_OUTCOMES.has(outcome)
}

const RUN_ICONS = {
  queued: 'loader-circle',
  running: 'loader-circle',
  finished: 'circle-check',
  partial: 'info',
  cancelled: 'info',
  provider_stop: 'circle-alert',
  failed: 'circle-alert',
}

const RUN_TONES = {
  finished: 'success',
  provider_stop: 'error',
  failed: 'error',
}

function toCount(value) {
  return Number.isFinite(value) && value > 0 ? Math.floor(value) : 0
}

// Map one safe RunStatus projection to a neutral view: a queued/indeterminate
// state, a determinate running state, or a terminal summary. The counters are
// exactly the entity/text units of the 03 projection.
export function runOutcomeView(run) {
  const outcome = typeof run?.outcome === 'string' ? run.outcome : 'running'
  const total = Number.isFinite(run?.total) && run.total > 0 ? Math.floor(run.total) : null
  const key = outcome === 'running' ? (total !== null ? 'running' : 'queued') : outcome
  const inFlight = key === 'queued' || key === 'running'
  return {
    key,
    icon: RUN_ICONS[key] ?? 'info',
    tone: RUN_TONES[key] ?? 'neutral',
    processed: toCount(run?.attempted),
    total,
    determinate: total !== null,
    // A non-terminal run without a server-sent total gets the honest
    // indeterminate bar (the real projection never sends `total` today).
    indeterminate: inFlight && total === null,
    // Only a queued/running icon spins; a finished circle-check does not.
    spins: inFlight,
    generated: toCount(run?.generated),
    skipped: toCount(run?.skipped),
    failed: toCount(run?.failed),
    startedAt: run?.started_at ?? null,
    taskId: run?.task_id ?? null,
  }
}

// The 2-minute worker/stall hint decision (D-14). Pure so node:test can drive an
// injected clock: `queuedSinceMs` is when the block entered the queued state,
// `lastProgressAtMs` when `attempted` last changed, `nowMs` the current time.
export function runHintState({ view, hasRunRow, queuedSinceMs, lastProgressAtMs, nowMs } = {}) {
  const key = view?.key
  if (key !== 'queued' && key !== 'running') return null
  const elapsed = (since) => Number.isFinite(since) && Number.isFinite(nowMs) && nowMs - since >= WORKER_HINT_MS
  if (key === 'queued') {
    // A run without a row, or with nothing processed yet, has not started. A
    // queued run that already attempted items is progressing without a total
    // and must never be called "waiting for a worker".
    const notStarted = hasRunRow !== true || view?.processed === 0
    if (notStarted) return elapsed(queuedSinceMs) ? 'waiting_worker' : null
  }
  return elapsed(lastProgressAtMs) ? 'stalled' : null
}

// Block visibility on a mount: only a `finished` result is ever hideable, and a
// clean finished run with a known zero counter does not render at all (D-07..D-10).
// `counterState` distinguishes "known zero" from "not loaded / failed".
export function runBlockState(view, {
  counterState = 'loading',
  openCount = null,
  dismissedTaskId = null,
  watched = false,
} = {}) {
  const key = view?.key
  if (key === 'queued' || key === 'running') return { visible: true, dismissible: false }
  if (key !== 'finished') return { visible: true, dismissible: false }
  if (
    dismissedTaskId !== null && dismissedTaskId !== undefined &&
    view?.taskId !== null && view?.taskId !== undefined &&
    String(dismissedTaskId) === String(view.taskId)
  ) {
    return { visible: false, dismissible: true }
  }
  // A run this mount watched reach `finished` stays visible and hideable, also
  // with zero generated suggestions.
  if (watched) return { visible: true, dismissible: true }
  if (counterState === 'ready') return { visible: toCount(openCount) > 0, dismissible: true }
  if (counterState === 'error') return { visible: true, dismissible: true }
  return { visible: false, dismissible: false }
}

// One module-local fill with exactly the host `interpolateDefault` semantics
// (frontend/src/shared/lib/i18n-defaults.js). The module stays import-free: the
// plugin-api specifier resolves only through the browser import map and would
// break `node --test`.
function fillTemplate(value, variables) {
  if (typeof value !== 'string') return ''
  return Object.entries(variables ?? {}).reduce(
    (text, [name, replacement]) => text.replaceAll(`{{${name}}}`, String(replacement)),
    value,
  )
}

const START_CONFIRM_DEFAULTS = {
  schemaTitle: 'Translate this schema with AI?',
  adminTitle: 'Translate the missing texts with AI?',
  background: 'The translation runs as a background task and takes a few minutes.',
  schemaScope: 'It covers the selected kinds in every enabled target language, at most {{limit}} items.',
  adminScopeOne: 'This run covers {{count}} missing text in this filter.',
  adminScopeOther: 'This run covers {{count}} missing texts in this filter.',
  adminScopeCapped: 'This run covers {{limit}} of the {{total}} missing texts in this filter. Start another run for the rest.',
  adminScopeUnknown: 'This run covers the missing texts in this filter, up to {{limit}} per run.',
  result: 'The result is suggestions for you to review. Nothing is saved automatically, and you can leave this page while it runs.',
  start: 'Start translation',
}

// The pre-start confirmation copy. `t` is the plugin translator
// `(key, fallback) => string`; every call carries the exact English fallback so
// a missing catalog entry still renders safe text.
export function buildStartConfirmCopy({ surface = 'schema', eligibleTotal = null, limit, t } = {}) {
  const translate = typeof t === 'function' ? t : (key, fallback) => fallback
  const appliedLimit = normalizeRunLimit(limit)
  const isAdmin = surface === 'admin'
  const title = isAdmin
    ? translate('start.confirm.admin.title', START_CONFIRM_DEFAULTS.adminTitle)
    : translate('start.confirm.schema.title', START_CONFIRM_DEFAULTS.schemaTitle)
  const background = translate('start.confirm.background', START_CONFIRM_DEFAULTS.background)
  let scope
  if (!isAdmin) {
    scope = fillTemplate(
      translate('start.confirm.schema.scope', START_CONFIRM_DEFAULTS.schemaScope),
      { limit: appliedLimit },
    )
  } else if (eligibleTotal > appliedLimit) {
    scope = fillTemplate(
      translate('start.confirm.admin.scope.capped', START_CONFIRM_DEFAULTS.adminScopeCapped),
      { limit: appliedLimit, total: eligibleTotal },
    )
  } else if (eligibleTotal === 1) {
    scope = fillTemplate(
      translate('start.confirm.admin.scope.one', START_CONFIRM_DEFAULTS.adminScopeOne),
      { count: eligibleTotal },
    )
  } else if (eligibleTotal >= 2) {
    scope = fillTemplate(
      translate('start.confirm.admin.scope.other', START_CONFIRM_DEFAULTS.adminScopeOther),
      { count: eligibleTotal },
    )
  } else {
    scope = fillTemplate(
      translate('start.confirm.admin.scope.unknown', START_CONFIRM_DEFAULTS.adminScopeUnknown),
      { limit: appliedLimit },
    )
  }
  const result = translate('start.confirm.result', START_CONFIRM_DEFAULTS.result)
  return {
    title,
    message: `${background} ${scope}\n\n${result}`,
    confirmLabel: translate('start.confirm.start', START_CONFIRM_DEFAULTS.start),
  }
}

// A start result carries the scope it captured before its POST. A surface
// compares it with the scope that is live after the await, so a late answer for
// a schema or language the user already left is ignored, not rendered. Two
// fields compared as strings: a numeric schema id equals its route-string form,
// and a field absent on both sides compares equal. A legacy result without a
// scope proves nothing (false); a live scope that is gone supersedes everything.
export function isStartSuperseded(captured, live) {
  if (!captured || typeof captured !== 'object') return false
  if (!live || typeof live !== 'object') return true
  return (
    String(captured.schemaId ?? '') !== String(live.schemaId ?? '') ||
    String(captured.language ?? '') !== String(live.language ?? '')
  )
}

// A bounded, non-overlapping poll of the latest run for one scope. It stops on
// unmount, on a terminal outcome and on permission loss; it never cancels the
// background task. `schedule`/`cancel` are injected so node:test can drive it.
export function createRunStatusController({
  api,
  kind = 'schema',
  schemaId,
  targetLanguage,
  onEvent,
  schedule,
  cancel,
} = {}) {
  const scheduleFn = typeof schedule === 'function' ? schedule : (fn, ms) => setTimeout(fn, ms)
  const cancelFn = typeof cancel === 'function' ? cancel : (handle) => clearTimeout(handle)
  const path = kind === 'ui' ? UI_RUNS_PATH : RUNS_PATH
  const params = kind === 'ui' ? { target_language: targetLanguage } : { schema_id: schemaId }

  let timer = null
  let stopped = true
  let inFlight = false
  let current = null
  let idle = false
  let gracePolls = 0
  let awaitedTaskId = null
  // A start that carries the task id keeps polling until THAT row appears,
  // also past the grace window and after an older terminal row was on screen.
  let keepPolling = false

  function emit(event) {
    if (typeof onEvent === 'function') onEvent(event)
  }

  function terminal() {
    return current !== null && isTerminalOutcome(current.outcome)
  }

  // A confirmed "no run" answer (404 or an empty 200 body) is ONE decision
  // point. Inside the post-start grace window it merely counts down and keeps
  // polling; once the window is spent the poller parks instead of asking again
  // every RUN_POLL_MS for a run that does not exist. A confirmed start with a
  // known task id keeps polling even past the window (D-14: the polling runs on).
  function noRun() {
    if (keepPolling) {
      gracePolls = Math.max(0, gracePolls - 1)
      idle = false
    } else if (gracePolls > 0) {
      gracePolls -= 1
      idle = false
    } else {
      idle = true
      gracePolls = 0
      awaitedTaskId = null
    }
    current = null
    emit({ type: 'run', run: null })
  }

  function cancelPending() {
    if (timer !== null) {
      cancelFn(timer)
      timer = null
    }
  }

  function stop() {
    stopped = true
    keepPolling = false
    awaitedTaskId = null
    cancelPending()
  }

  async function load() {
    if (inFlight) return current
    inFlight = true
    try {
      const response = await api.get(path, { params })
      const run = response?.data ?? null
      if (run === null) {
        noRun()
        return null
      }
      // `latest_for_schema`/`latest_for_language` order by `started_at desc`, so
      // before the worker has created the row a start answers with the PREVIOUS
      // run. While a started task is awaited, a different task id is just as
      // "not ours yet" as a 404: count the grace down, emit nothing and leave
      // `current` null — a previous run must never be announced as the started one.
      if (awaitedTaskId !== null && String(run.task_id) !== String(awaitedTaskId)) {
        if (gracePolls > 0) gracePolls -= 1
        idle = false
        return current
      }
      current = run
      idle = false
      gracePolls = 0
      awaitedTaskId = null
      keepPolling = false
      emit({ type: 'run', run: current })
      return current
    } catch (error) {
      const status = error?.response?.status
      if (status === 404) {
        noRun()
        return null
      }
      const code = classifyTranslationError(error)
      emit({ type: 'run_error', code })
      if (code === 'permission' || code === null) stop()
      return current
    } finally {
      inFlight = false
    }
  }

  function scheduleNext() {
    if (stopped || idle) return
    // A terminal run parks the poller unless a confirmed start still awaits its
    // own (not yet created) run row.
    if (terminal() && !keepPolling) return
    // At most one live timer: a new schedule retires the previous handle
    // instead of orphaning it.
    cancelPending()
    timer = scheduleFn(() => {
      void tick()
    }, RUN_POLL_MS)
  }

  async function tick() {
    timer = null
    if (stopped) return
    await load()
    scheduleNext()
  }

  async function start({ awaitRun = false, taskId = null } = {}) {
    cancelPending()
    stopped = false
    idle = false
    keepPolling = Boolean(awaitRun && taskId)
    gracePolls = awaitRun ? RUN_START_GRACE_POLLS : 0
    awaitedTaskId = awaitRun && taskId ? taskId : null
    // A confirmed start with a task id drops whatever run was on screen (often
    // the previous terminal one) before the first request, so the queued state
    // is honest from the first render.
    if (keepPolling) {
      current = null
      emit({ type: 'run', run: null })
    }
    await tick()
    return current
  }

  // One re-check on a client signal (visible tab, focus). It never re-enables
  // background polling on its own: only an existing run schedules the next poll,
  // and a concurrent probe or a stopped/active controller is left alone.
  async function resume() {
    if (stopped || !idle || inFlight) return current
    await load()
    if (current !== null && !terminal()) scheduleNext()
    return current
  }

  return { start, stop, load, resume, terminal, isIdle: () => idle, getCurrent: () => current }
}

// Bind a client-side "look again" signal to an idle run controller. The module
// itself stays DOM-free: `doc`/`win` are injected (SchemaSection passes the real
// globals, the tests pass plain fakes), and the returned function unsubscribes.
export function bindResumeOnVisible(controller, { doc, win } = {}) {
  if (typeof controller?.resume !== 'function' || typeof doc?.addEventListener !== 'function') {
    return () => {}
  }
  function onSignal() {
    if (doc.visibilityState === 'hidden') return
    void controller.resume()
  }
  doc.addEventListener('visibilitychange', onSignal)
  const winBound = typeof win?.addEventListener === 'function'
  if (winBound) win.addEventListener('focus', onSignal)
  return () => {
    if (typeof doc.removeEventListener === 'function') doc.removeEventListener('visibilitychange', onSignal)
    if (winBound && typeof win.removeEventListener === 'function') win.removeEventListener('focus', onSignal)
  }
}

// One deliberate schema-run start through the real Core POST /tasks gate. It
// never fabricates a plugin start proxy; a second click while in flight is
// refused synchronously.
export function createSchemaTranslationController({ api, schemaId, onEvent } = {}) {
  let pending = false

  async function start({ translationTypes, maxItems } = {}) {
    const selection =
      translationTypes === undefined ? null : normalizeTranslationTypes(translationTypes)
    if (translationTypes !== undefined && selection.length === 0) {
      return { ok: false, reason: 'invalid' }
    }
    if (pending) return { ok: false, reason: 'pending' }
    pending = true
    // The scope this POST belongs to; the surface compares it after the await.
    const scope = { schemaId }
    try {
      const response = await api.post(TASKS_PATH, {
        tasktype: SCHEMA_TASK_TYPE,
        schema_id: schemaId,
        plugin_parameters: {
          ...(selection ? { translation_types: selection } : {}),
          max_items: normalizeRunLimit(maxItems),
        },
        current_step: null,
      })
      const task = response?.data ?? null
      if (typeof onEvent === 'function') onEvent({ type: 'started', task })
      return { ok: true, task, scope }
    } catch (error) {
      const code = classifyTranslationError(error)
      if (code === null) return { ok: false, reason: 'ignored', scope }
      return { ok: false, reason: 'error', code, scope }
    } finally {
      pending = false
    }
  }

  return { start, isPending: () => pending }
}

// ---------------------------------------------------------------------------
// UI language runs + explicit existing-table review/apply (S3/S4,
// D-03/D-06/D-08..D-12/D-15)
// ---------------------------------------------------------------------------

// Normalize the current admin filter into the strict language/filter shape the
// candidate/suggestion reads, the `ai-translation.ui-bulk` task parameters and
// the apply body all share. A set namespace forces `namespace_is_null` false (the
// strict contradiction guard); the "only missing" checkbox is deliberately
// ignored because the server selection already excludes non-missing keys and it
// never changes eligibility.
export function normalizeUiParams({ language, namespace, namespaceIsNull, search } = {}) {
  const targetLanguage = typeof language === 'string' ? language.trim().toLowerCase() : ''
  const ns = typeof namespace === 'string' && namespace.trim() !== '' ? namespace.trim() : null
  const q = typeof search === 'string' && search.trim() !== '' ? search.trim() : null
  return {
    target_language: targetLanguage,
    namespace: ns,
    namespace_is_null: ns === null ? Boolean(namespaceIsNull) : false,
    q,
  }
}

// Distinguish the two distinct empty states the admin row must show and flag a
// count above the chosen run limit. Eligibility never depends on the
// only-missing checkbox.
export function classifyEligibility(candidates, limit = DEFAULT_RUN_LIMIT) {
  const eligibleTotal = toCount(candidates?.eligible_total)
  const missingTotal = toCount(candidates?.missing_total)
  let state = 'eligible'
  if (missingTotal === 0) state = 'none_missing'
  else if (eligibleTotal === 0) state = 'missing_not_eligible'
  return {
    state,
    eligibleTotal,
    missingTotal,
    overCap: eligibleTotal > normalizeRunLimit(limit),
    hasMore: candidates?.has_more === true,
  }
}

// Side-effect-free presence predicate for the admin action family: absent in the
// authored English source language, present with a configured LLM OR readable
// open suggestions, and failing closed on any error.
export async function uiPresent({ api, language } = {}) {
  const target = typeof language === 'string' ? language.trim().toLowerCase() : ''
  if (target === '' || target === 'en') return false
  try {
    const response = await api.get(UI_STATUS_PATH, { params: { target_language: target } })
    const data = response?.data ?? {}
    if (data.available === true) return true
    return toCount(data.open_count) > 0
  } catch {
    return false
  }
}

// Classify one apply attempt into exactly one honest outcome. A confirmed
// rejection is distinct from an unreceived transport response; the caller blocks
// a replay until a fresh reconciliation.
export function reconcileApplyOutcome(result) {
  if (result && result.error) {
    const error = result.error
    const status = error?.response?.status
    const code = error?.response?.data?.detail?.code
    if (code === 'transaction_failed' || status === 409) return { status: 'rejected' }
    if (code === 'outcome_unknown' || status === 503 || status === undefined) return { status: 'unknown' }
    const category = classifyTranslationError(error)
    if (category === null) return { status: 'ignored' }
    return { status: 'error', code: category }
  }
  const data = result?.response?.data ?? {}
  return {
    status: 'confirmed',
    written: toCount(data.written),
    skipped: toCount(data.skipped),
    invalid: toCount(data.invalid),
    results: Array.isArray(data.results) ? data.results : [],
  }
}

// Map one authorized UiSuggestionView row to the neutral review row + draft the
// host table projects. An unusable row is dropped rather than displayed.
function uiSuggestionToRow(item) {
  if (!item || typeof item !== 'object') return null
  if (!isReference(item.suggestion_id)) return null
  const key = typeof item.key === 'string' ? item.key : ''
  if (key === '') return null
  return {
    uiStringId: String(item.suggestion_id),
    namespace: typeof item.namespace === 'string' && item.namespace !== '' ? item.namespace : null,
    key,
    codeDefault: typeof item.source_text === 'string' ? item.source_text : '',
    reference: item.suggestion_id,
    value: typeof item.proposed_text === 'string' ? item.proposed_text : '',
  }
}

// The admin review/apply controller: one deliberate start per click, a
// language-wide status poll, a scope-fenced review projection with local edits,
// an explicit displayed-block apply and a per-row discard. It owns no provider
// client and never replays an uncertain write.
export function createUiTranslationController({
  api,
  getFilters,
  getScopeRevision,
  getLimit,
  publishReview,
  leaveReview,
  refreshCatalog,
  canOpenReviewModal,
  onEvent,
  invalidReasonText,
  schedule,
  cancel,
} = {}) {
  const scheduleFn = typeof schedule === 'function' ? schedule : (fn, ms) => setTimeout(fn, ms)
  const cancelFn = typeof cancel === 'function' ? cancel : (handle) => clearTimeout(handle)

  let runController = null
  let runControllerLanguage = null
  let pendingStart = false
  let autoReviewPending = false
  let blocked = false
  let eligibility = null
  let suggestionTotal = 0
  // 'loading' until the first counter answer; 'ready'/'error' distinguish a
  // known zero from an unknown one (a failed read must never hide a result).
  let counterState = 'loading'
  let review = null
  let currentRun = null
  const draftOverrides = new Map()
  const invalidIds = new Set()

  function emit(event) {
    if (typeof onEvent === 'function') onEvent(event)
  }

  function params() {
    const filters = typeof getFilters === 'function' ? getFilters() : {}
    return normalizeUiParams(filters ?? {})
  }

  function currentLimit() {
    return normalizeRunLimit(typeof getLimit === 'function' ? getLimit() : DEFAULT_RUN_LIMIT)
  }

  function revision() {
    return typeof getScopeRevision === 'function' ? getScopeRevision() : 0
  }

  function getReview() {
    return review
  }

  // The modal-capability getter (D-02/D-06): read lazily, like `getFilters`, so
  // the single controller instance sees the additive host prop the surface
  // currently holds. A host without the prop keeps the table review untouched.
  function modalCapable() {
    return typeof canOpenReviewModal === 'function' && canOpenReviewModal() === true
  }

  // Retire the current run controller race-safely: flip its own flag first, so
  // a poll that was already in flight cannot emit its row afterwards.
  function retireRunController() {
    if (runController === null) return false
    runController.retire()
    runController.stop()
    runController = null
    runControllerLanguage = null
    currentRun = null
    return true
  }

  function buildRunController(language) {
    let retired = false
    let controller = null
    controller = createRunStatusController({
      api,
      kind: 'ui',
      targetLanguage: language,
      onEvent: (event) => {
        if (retired) return
        if (event.type === 'run') {
          currentRun = event.run
          emit({ type: 'run', run: event.run })
          if (event.run && isTerminalOutcome(event.run.outcome)) {
            controller.stop()
            if (autoReviewPending && toCount(event.run.generated) > 0) {
              autoReviewPending = false
              // A modal-capable host never opens a review by itself (UI-SPEC
              // §4): the count refresh is the only effect and no session is
              // published. Without the prop the automatic table review stays
              // exactly as today.
              if (modalCapable()) void load()
              else void enterReview({ focus: false, automatic: true })
            }
          }
        } else if (event.type === 'run_error') {
          emit({ type: 'run_error', code: event.code })
        }
      },
      schedule: scheduleFn,
      cancel: cancelFn,
    })
    return {
      start: (options) => controller.start(options),
      stop: () => controller.stop(),
      resume: () => controller.resume(),
      retire: () => {
        retired = true
      },
    }
  }

  // One language-change entry point that works without a start: retire the old
  // language's poller and drop its run so its rows can neither be emitted nor
  // rendered in the new language. Never creates a controller; no-op when the
  // language did not change.
  function setLanguage(language) {
    if (runController === null) return
    const next = typeof language === 'string' ? language : ''
    if (runControllerLanguage === next) return
    if (retireRunController()) emit({ type: 'run', run: null })
  }

  function ensureRunController(language) {
    // A start whose language no longer matches the live filters is superseded:
    // the surface must not poll the left language for this task id.
    const live = params().target_language
    if (typeof language !== 'string' || language !== live) return null
    if (runController !== null) {
      if (runControllerLanguage === language) return runController
      if (retireRunController()) emit({ type: 'run', run: null })
    }
    runControllerLanguage = language
    runController = buildRunController(language)
    return runController
  }

  // Acquire the live language's existing run on mount (D-07/D-09/D-10): build
  // the same language-bound controller a start uses and start it with no
  // awaited task, so the first GET happens at once and a queued/running row
  // renders without a start in this mount. A mount acquisition is not a start:
  // it never POSTs a task, never publishes or opens a review, and the fresh
  // acquisition path clears an armed auto-review intent left by an earlier
  // confirmed start, so an acquired terminal row can never fire it. An existing
  // poller for the live language is left untouched (it still owns its
  // keep-polling/awaited task and the start's auto-review intent).
  function loadRun(language) {
    const live = params().target_language
    const target = typeof language === 'string' ? language : live
    if (typeof target !== 'string' || target === '' || target !== live) {
      return Promise.resolve(null)
    }
    if (runController !== null && runControllerLanguage === target) {
      return Promise.resolve(currentRun)
    }
    const controller = ensureRunController(target)
    if (controller === null) return Promise.resolve(null)
    autoReviewPending = false
    return controller.start()
  }

  // Read the current-scope eligibility block and the filter-wide open count.
  async function load() {
    const query = params()
    const limit = currentLimit()
    const [candidates, suggestions] = await Promise.allSettled([
      api.get(UI_CANDIDATES_PATH, { params: { ...query, limit } }),
      api.get(UI_SUGGESTIONS_PATH, { params: query }),
    ])
    eligibility =
      candidates.status === 'fulfilled'
        ? classifyEligibility(candidates.value?.data, limit)
        : null
    suggestionTotal = suggestions.status === 'fulfilled' ? toCount(suggestions.value?.data?.total) : 0
    counterState = suggestions.status === 'fulfilled' ? 'ready' : 'error'
    emit({ type: 'eligibility', eligibility, suggestionTotal, counterState })
    return { eligibility, suggestionTotal, counterState }
  }

  // One deliberate click starts one run for the current language/filter. It
  // never starts the next block on its own.
  async function start({ maxItems } = {}) {
    if (pendingStart) return { ok: false, reason: 'pending' }
    pendingStart = true
    const query = params()
    const scope = { language: query.target_language }
    const limit = normalizeRunLimit(maxItems ?? currentLimit())
    try {
      const response = await api.post(TASKS_PATH, {
        tasktype: UI_TASK_TYPE,
        plugin_parameters: { ...query, max_items: limit },
        current_step: null,
      })
      const task = response?.data ?? null
      const controller = ensureRunController(query.target_language)
      if (controller === null) {
        // The editor language moved while the POST was in flight; the task
        // belongs to the old language and no poller may be built for it.
        autoReviewPending = false
        return { ok: false, reason: 'superseded', task, scope }
      }
      autoReviewPending = true
      controller.stop()
      void controller.start({ awaitRun: true, taskId: task?.id ?? null })
      emit({ type: 'started', task })
      return { ok: true, task, scope }
    } catch (error) {
      const code = classifyTranslationError(error)
      if (code === null) return { ok: false, reason: 'ignored', scope }
      emit({ type: 'start_error', code })
      return { ok: false, reason: 'error', code, scope }
    } finally {
      pendingStart = false
    }
  }

  // The Core modal's close signal (D-02/D-06): the host has already dropped its
  // projection, so clear the plugin's own review and draft overrides, tell the
  // surface (which unmounts the portal and its outcome block) and refresh the
  // browse count.
  function handleReviewClosed() {
    clearReview()
    emit({ type: 'review_closed' })
    void load()
  }

  // Enter the narrowed review view: publish the current ≤100 namespace/key rows
  // and draft references to the existing table or the Core modal, preserving any
  // local edits. A scope that has already changed is fenced out.
  async function enterReview({ focus = true, automatic = false } = {}) {
    const query = params()
    const capturedRevision = revision()
    let response
    try {
      response = await api.get(UI_SUGGESTIONS_PATH, { params: query })
    } catch (error) {
      const code = classifyTranslationError(error)
      return { ok: false, reason: 'error', code }
    }
    if (revision() !== capturedRevision) return { ok: false, reason: 'stale' }

    const items = Array.isArray(response?.data?.items) ? response.data.items : []
    const mapped = items.map(uiSuggestionToRow).filter(Boolean)
    if (mapped.length === 0) {
      review = null
      if (typeof leaveReview === 'function') leaveReview()
      emit({ type: 'review_empty', automatic })
      return { ok: true, count: 0, rows: [], drafts: [], total: 0 }
    }

    const rows = mapped.map((row) => ({
      uiStringId: row.uiStringId,
      namespace: row.namespace,
      key: row.key,
      codeDefault: row.codeDefault,
    }))
    const reasonText = typeof invalidReasonText === 'function' ? invalidReasonText() : null
    const drafts = mapped.map((row) => ({
      uiStringId: row.uiStringId,
      value: draftOverrides.has(row.uiStringId) ? draftOverrides.get(row.uiStringId) : row.value,
      reference: row.reference,
      ...(invalidIds.has(row.uiStringId) ? { invalid: true, reasonText } : {}),
    }))
    const total = toCount(response?.data?.total) || mapped.length

    const published =
      typeof publishReview === 'function'
        ? publishReview({
            scopeRevision: capturedRevision,
            rows,
            drafts,
            total,
            onDraftChange: setDraftValue,
            onDiscard: discard,
            onClosed: handleReviewClosed,
          })
        : true
    if (published === false) {
      review = null
      return { ok: false, reason: 'stale' }
    }

    review = { rows: rows.map((row, index) => ({ ...row, draft: { ...drafts[index] } })), drafts, total }
    emit({ type: 'review', count: mapped.length, total, focus, automatic })
    return { ok: true, count: mapped.length, rows, drafts, total }
  }

  // Local-only draft edit: never autosaves.
  function setDraftValue(uiStringId, value) {
    if (!isReference(uiStringId)) return false
    const id = String(uiStringId)
    const next = typeof value === 'string' ? value : ''
    draftOverrides.set(id, next)
    if (review) {
      const draft = review.drafts.find((entry) => entry.uiStringId === id)
      if (draft) draft.value = next
      const row = review.rows.find((entry) => entry.uiStringId === id)
      if (row?.draft) row.draft.value = next
    }
    return true
  }

  function removeSettledRows(results) {
    if (!review) return
    const settled = new Set()
    invalidIds.clear()
    for (const row of Array.isArray(results) ? results : []) {
      if (row?.status === 'written' || row?.status === 'skipped') settled.add(String(row.suggestion_id))
      else if (row?.status === 'invalid') invalidIds.add(String(row.suggestion_id))
    }
    if (settled.size === 0) return
    settled.forEach((id) => draftOverrides.delete(id))
    review.rows = review.rows.filter((row) => !settled.has(row.uiStringId))
    review.drafts = review.drafts.filter((draft) => !settled.has(draft.uiStringId))
    review.total = Math.max(0, review.total - settled.size)
    if (review.rows.length === 0) review = null
  }

  // Commit exactly the displayed, edited drafts. No transport replay; a confirmed
  // rejection and an unknown outcome are distinct and an unknown outcome blocks
  // another apply until reconciliation.
  async function apply() {
    if (blocked) return { status: 'blocked' }
    if (!review || review.drafts.length === 0) return { status: 'empty' }
    const query = params()
    const items = review.drafts.map((draft) => ({ suggestion_id: draft.reference, value: draft.value }))
    let response
    let error
    try {
      response = await api.post(
        UI_APPLY_PATH,
        {
          target_language: query.target_language,
          namespace: query.namespace,
          namespace_is_null: query.namespace_is_null,
          q: query.q,
          items,
        },
        { skipRateLimitRetry: true },
      )
    } catch (caught) {
      error = caught
    }
    const outcome = reconcileApplyOutcome(error ? { error } : { response })
    if (outcome.status === 'confirmed') {
      // Resolve the display keys before removeSettledRows() drops skipped rows;
      // the result message must never fall back to the opaque suggestion id.
      const skippedKeys = (Array.isArray(outcome.results) ? outcome.results : [])
        .filter((row) => row?.status === 'skipped')
        .map((row) => review.rows.find((entry) => entry.uiStringId === String(row.suggestion_id))?.key)
        .filter((key) => typeof key === 'string' && key !== '')
      outcome.skippedKeys = skippedKeys
      emit({
        type: 'applied',
        written: outcome.written,
        skipped: outcome.skipped,
        invalid: outcome.invalid,
        skippedKeys,
      })
      if (typeof refreshCatalog === 'function') refreshCatalog()
      removeSettledRows(outcome.results)
      void enterReview({ focus: false })
      return outcome
    }
    if (outcome.status === 'unknown') {
      blocked = true
      emit({ type: 'apply_unknown' })
      return outcome
    }
    if (outcome.status === 'rejected') {
      emit({ type: 'apply_rejected' })
      return outcome
    }
    emit({ type: 'apply_error', code: outcome.code })
    return outcome
  }

  // Refetch the current suggestions + catalogue after an unknown outcome; this is
  // the only thing that lifts the replay block.
  async function reconcile() {
    blocked = false
    await load()
    if (review) await enterReview({ focus: false })
    return { ok: true }
  }

  // Discard one row only after a confirmed server tombstone; otherwise it stays.
  async function discard(uiStringId) {
    if (!isReference(uiStringId)) return false
    const id = String(uiStringId)
    const query = params()
    try {
      await api.delete(uiDiscardPath(uiStringId), {
        params: {
          target_language: query.target_language,
          namespace: query.namespace,
          namespace_is_null: query.namespace_is_null,
          q: query.q,
        },
      })
    } catch {
      emit({ type: 'discard_error', uiStringId: id })
      return false
    }
    draftOverrides.delete(id)
    invalidIds.delete(id)
    if (review) {
      review.rows = review.rows.filter((row) => row.uiStringId !== id)
      review.drafts = review.drafts.filter((draft) => draft.uiStringId !== id)
      review.total = Math.max(0, review.total - 1)
      if (review.rows.length === 0) review = null
    }
    emit({ type: 'discarded', uiStringId: id })
    return true
  }

  function stop() {
    if (runController) runController.stop()
  }

  // Client-signal re-check (visible tab/focus): only the run controller decides
  // whether there is anything to poll.
  function resume() {
    if (runController) return runController.resume()
    return Promise.resolve(null)
  }

  // A new scope always returns to browse: drop the projection and local edits,
  // and release an unknown-outcome apply block that no longer protects a scope.
  function clearReview() {
    review = null
    draftOverrides.clear()
    invalidIds.clear()
    blocked = false
  }

  return {
    load,
    loadRun,
    start,
    setLanguage,
    enterReview,
    setDraftValue,
    apply,
    reconcile,
    discard,
    stop,
    resume,
    clearReview,
    blocked: () => blocked,
    getEligibility: () => eligibility,
    getSuggestionTotal: () => suggestionTotal,
    getCounterState: () => counterState,
    getReview,
    getRun: () => currentRun,
  }
}
