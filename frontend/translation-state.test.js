// Phase 307 (AITR-01/02/03): unit tests for the ai-translation plugin's pure,
// React-free controllers. No DOM, no React, no network.
//
//   node --test plugins/ai-translation/frontend/translation-state.test.js
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'

import {
  DEFAULT_RUN_LIMIT,
  GENERATE_TIMEOUT_MS,
  PANEL_APPLY_PATH,
  PANEL_GENERATE_PATH,
  PANEL_STATUS_PATH,
  PANEL_SUGGESTIONS_PATH,
  RUN_LIMIT_OPTIONS,
  RUN_POLL_MS,
  RUN_START_GRACE_POLLS,
  RUNS_PATH,
  SCHEMA_CANDIDATES_PATH,
  SCHEMA_TASK_TYPE,
  SCHEMA_TRANSLATION_TYPES,
  TASKS_PATH,
  UI_APPLY_PATH,
  UI_CANDIDATES_PATH,
  UI_RUNS_PATH,
  UI_STATUS_PATH,
  UI_SUGGESTIONS_PATH,
  UI_TASK_TYPE,
  WORKER_HINT_MS,
  bindResumeOnVisible,
  buildStartConfirmCopy,
  classifyEligibility,
  classifyTranslationError,
  createPanelTranslationController,
  createRunStatusController,
  createSchemaTranslationController,
  createUiTranslationController,
  dataDiscardPath,
  isStartSuperseded,
  isTerminalOutcome,
  loadSchemaCandidates,
  normalizeTranslationTypes,
  normalizeUiParams,
  panelIsPresent,
  reconcileApplyOutcome,
  retryAllowed,
  runBlockState,
  runHintState,
  runOutcomeView,
  schemaCandidatesQuery,
  schemaMissingDisplay,
  schemaStartBlock,
  statusParamsFor,
  summarizeSchemaCandidates,
  uiDiscardPath,
  uiPresent,
} from './translation-state.js'

// A minimal authenticated-client stand-in that records every call and returns
// scripted axios-shaped responses. `respond(path, config)` lets a test decide
// per call; anything unscripted resolves to an empty body.
function createFakeApi({ respond } = {}) {
  const calls = []
  const record = (method) => (path, bodyOrConfig, maybeConfig) => {
    const entry = { method, path }
    if (method === 'get' || method === 'delete') {
      entry.config = bodyOrConfig
    } else {
      entry.body = bodyOrConfig
      entry.config = maybeConfig
    }
    calls.push(entry)
    if (typeof respond === 'function') {
      const result = respond(entry)
      if (result !== undefined) return Promise.resolve(result)
    }
    return Promise.resolve({ data: null })
  }
  return {
    calls,
    get: record('get'),
    post: record('post'),
    delete: record('delete'),
  }
}

function createFakeRequestScope() {
  const scope = {
    attempts: [],
    current: null,
    beginAttempt() {
      let attempt
      const controller = new AbortController()
      attempt = {
        signal: controller.signal,
        isCurrent: () => scope.current === attempt && !controller.signal.aborted,
        accepted: null,
        abort() {
          controller.abort()
        },
      }
      scope.current = attempt
      scope.attempts.push(attempt)
      return attempt
    },
    invalidate(attempt) {
      if (scope.current === attempt) scope.current = null
      attempt.abort()
    },
  }
  return scope
}

function deferred() {
  let resolve
  let reject
  const promise = new Promise((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

function flush() {
  return new Promise((resolve) => setImmediate(resolve))
}

// Minimal DOM stand-ins: the binding helper takes them injected, so no jsdom.
function createFakeDoc(visibilityState = 'visible') {
  const handlers = new Map()
  return {
    visibilityState,
    addEventListener(type, fn) {
      handlers.set(type, [...(handlers.get(type) ?? []), fn])
    },
    removeEventListener(type, fn) {
      handlers.set(type, (handlers.get(type) ?? []).filter((entry) => entry !== fn))
    },
    emit(type) {
      for (const fn of handlers.get(type) ?? []) fn()
    },
    listenerCount(type) {
      return (handlers.get(type) ?? []).length
    },
  }
}

function createFakeWin() {
  const doc = createFakeDoc()
  return {
    addEventListener: doc.addEventListener,
    removeEventListener: doc.removeEventListener,
    emit: doc.emit,
    listenerCount: doc.listenerCount,
  }
}

const SUGGESTION = {
  suggestion_id: '11111111-1111-1111-1111-111111111111',
  translation_type: 'object_type',
  entity_id: '22222222-2222-2222-2222-222222222222',
  field: 'name',
  language_code: 'de',
  proposed_text: 'Server',
  source_text: 'Server',
  status: 'pending',
}

describe('classifyTranslationError', () => {
  it('maps each fixed typed failure to its category', () => {
    const cases = [
      [{ response: { status: 403 } }, 'permission'],
      [{ response: { status: 429 } }, 'rate_limited'],
      [{ response: { status: 504 } }, 'timeout'],
      [{ response: { status: 502 } }, 'unreachable'],
      [{ response: { status: 500 } }, 'unexpected'],
      [{ response: { status: 503, data: { detail: { code: 'not_configured' } } } }, 'not_configured'],
      [{ response: { status: 409, data: { detail: { code: 'already_running' } } } }, 'already_running'],
      [{ response: { status: 422, data: { detail: { code: 'input_rejected' } } } }, 'input_rejected'],
      [{ response: { status: 422 } }, 'invalid_result'],
      [{ code: 'ECONNABORTED' }, 'timeout'],
      [{ code: 'ERR_NETWORK' }, 'unreachable'],
    ]
    for (const [error, expected] of cases) {
      assert.equal(classifyTranslationError(error), expected, JSON.stringify(error))
    }
  })

  it('returns null for a globally handled 401', () => {
    assert.equal(classifyTranslationError({ response: { status: 401 } }), null)
  })

  it('excludes configuration, permission and conflict from retry', () => {
    assert.equal(retryAllowed('timeout'), true)
    assert.equal(retryAllowed('unexpected'), true)
    assert.equal(retryAllowed('not_configured'), false)
    assert.equal(retryAllowed('permission'), false)
    assert.equal(retryAllowed('already_running'), false)
  })
})

describe('panelIsPresent — side-effect free predicate', () => {
  it('is present when the LLM is available even with no open suggestions', async () => {
    const api = createFakeApi({ respond: () => ({ data: { available: true, open_count: 0 } }) })
    assert.equal(await panelIsPresent({ api, entityType: 'object_type', entityId: 'e1' }), true)
    assert.equal(api.calls.length, 1)
    assert.equal(api.calls[0].path, PANEL_STATUS_PATH)
  })

  it('is present for existing open suggestions without a configured LLM', async () => {
    const api = createFakeApi({ respond: () => ({ data: { available: false, open_count: 3 } }) })
    assert.equal(await panelIsPresent({ api, entityType: 'object_type', entityId: 'e1' }), true)
  })

  it('is absent with nothing to deliver and fails closed on an error', async () => {
    const empty = createFakeApi({ respond: () => ({ data: { available: false, open_count: 0 } }) })
    assert.equal(await panelIsPresent({ api: empty, entityType: 'object_type', entityId: 'e1' }), false)

    const failing = createFakeApi({ respond: () => Promise.reject({ response: { status: 500 } }) })
    assert.equal(await panelIsPresent({ api: failing, entityType: 'object_type', entityId: 'e1' }), false)
  })

  it('never delivers a draft from inside the predicate', async () => {
    let delivered = 0
    const api = createFakeApi({ respond: () => ({ data: { available: true, open_count: 1 } }) })
    await panelIsPresent({ api, entityType: 'object_type', entityId: 'e1' })
    assert.equal(delivered, 0)
    assert.equal(api.calls.some((c) => c.path === PANEL_SUGGESTIONS_PATH), false)
  })
})

function buildPanel(overrides = {}) {
  const api = overrides.api ?? createFakeApi({ respond: (entry) => {
    if (entry.path === PANEL_GENERATE_PATH) return { data: [SUGGESTION] }
    if (entry.path === PANEL_SUGGESTIONS_PATH) return { data: [SUGGESTION] }
    return { data: null }
  } })
  const scope = overrides.requestScope ?? createFakeRequestScope()
  const events = []
  const accepted = []
  const eligible = overrides.eligible ?? [{ field: 'name', language: 'de' }]
  let handlerSet = null
  const controller = createPanelTranslationController({
    api,
    requestScope: scope,
    entityType: 'object_type',
    entityId: '22222222-2222-2222-2222-222222222222',
    sessionId: 'panel-1',
    scopeRevision: 1,
    registerDraftHandlers: (handlers) => {
      handlerSet = handlers
      return () => {
        handlerSet = null
      }
    },
    acceptDraft: (payload) => {
      accepted.push(payload)
      return { applied: payload.proposals, skipped: [], rejected: [] }
    },
    getEligiblePairs: () => eligible,
    onEvent: (event) => events.push(event),
    ...overrides.controller,
  })
  return {
    controller,
    api,
    scope,
    events,
    accepted,
    getHandlerSet: () => handlerSet,
  }
}

describe('createPanelTranslationController — one explicit generation', () => {
  it('sends exactly one authenticated call and delivers the mapped proposals', async () => {
    const { controller, api, accepted, events } = buildPanel()

    const result = await controller.generate()

    assert.equal(result.ok, true)
    assert.equal(api.calls.length, 1)
    const call = api.calls[0]
    assert.equal(call.method, 'post')
    assert.equal(call.path, PANEL_GENERATE_PATH)
    assert.deepEqual(call.body, {
      translation_type: 'object_type',
      entity_id: '22222222-2222-2222-2222-222222222222',
    })
    assert.equal(call.config.timeout, GENERATE_TIMEOUT_MS)
    assert.equal(call.config.skipRateLimitRetry, true)
    assert.ok(call.config.signal, 'the attempt signal is passed to the client')

    assert.equal(accepted.length, 1)
    assert.equal(accepted[0].sessionId, 'panel-1')
    assert.equal(accepted[0].scopeRevision, 1)
    assert.deepEqual(accepted[0].proposals, [
      {
        field: 'name',
        language: 'de',
        value: 'Server',
        reference: '11111111-1111-1111-1111-111111111111',
      },
    ])
    assert.equal(events.at(-1).type, 'generated')
  })

  it('refuses a duplicate submit while a request is in flight', async () => {
    const gate = deferred()
    const api = createFakeApi({ respond: (entry) => (entry.path === PANEL_GENERATE_PATH ? gate.promise : { data: null }) })
    const { controller } = buildPanel({ api })

    const first = controller.generate()
    const second = await controller.generate()

    assert.equal(second.ok, false)
    assert.equal(second.reason, 'pending')
    assert.equal(api.calls.length, 1)

    gate.resolve({ data: [SUGGESTION] })
    await first
  })

  it('sends no request when no pair is eligible', async () => {
    const { controller, api } = buildPanel({ eligible: [] })
    const result = await controller.generate()
    assert.equal(result.ok, false)
    assert.equal(result.reason, 'no_eligible')
    assert.equal(api.calls.length, 0)
  })

  it('ignores a success whose attempt is no longer current', async () => {
    const gate = deferred()
    const api = createFakeApi({ respond: (entry) => (entry.path === PANEL_GENERATE_PATH ? gate.promise : { data: null }) })
    const { controller, scope, accepted } = buildPanel({ api })

    const pending = controller.generate()
    scope.invalidate(scope.attempts[0])
    gate.resolve({ data: [SUGGESTION] })

    const result = await pending
    assert.equal(result.reason, 'stale')
    assert.equal(accepted.length, 0)
  })

  it('reports a current typed failure once', async () => {
    const api = createFakeApi({ respond: (entry) => (entry.path === PANEL_GENERATE_PATH ? Promise.reject({ response: { status: 504 } }) : { data: null }) })
    const { controller, events } = buildPanel({ api })

    const result = await controller.generate()
    assert.equal(result.ok, false)
    assert.equal(result.code, 'timeout')
    assert.deepEqual(events.at(-1), { type: 'error', code: 'timeout' })
  })

  it('renders nothing for a 401 and never fires an error event', async () => {
    const api = createFakeApi({ respond: (entry) => (entry.path === PANEL_GENERATE_PATH ? Promise.reject({ response: { status: 401 } }) : { data: null }) })
    const { controller, events } = buildPanel({ api })

    const result = await controller.generate()
    assert.equal(result.reason, 'ignored')
    assert.equal(events.length, 0)
  })

  it('resolves the live session identity at delivery time, not the frozen constructor value', async () => {
    // The host swaps its draft session after mount; the controller must deliver
    // against whatever identity is current when the proposal is ready.
    const live = { sessionId: 'panel-1', scopeRevision: 1 }
    const { controller, accepted } = buildPanel({ controller: { getSession: () => live } })

    live.sessionId = 'panel-2'
    live.scopeRevision = 7
    await controller.loadExistingSuggestions()

    assert.equal(accepted.length, 1)
    assert.equal(accepted[0].sessionId, 'panel-2')
    assert.equal(accepted[0].scopeRevision, 7)
  })

  it('accepts the documented panel request scope shape without an attempt facade', async () => {
    // The panel host contract is { isCurrent(), signal }; beginAttempt() is an
    // optional facade used by other hosts. A scope with only the documented
    // shape must still run exactly one generation and deliver its proposals.
    let current = true
    const panelScope = { isCurrent: () => current, signal: undefined }
    const api = createFakeApi({
      respond: (entry) => (entry.path === PANEL_GENERATE_PATH ? { data: [SUGGESTION] } : { data: null }),
    })
    const { controller, accepted, api: fakeApi } = buildPanel({
      api,
      requestScope: { isCurrent: () => current },
      controller: { getRequestScope: () => panelScope },
    })

    const result = await controller.generate()
    assert.equal(result.ok, true)
    assert.equal(accepted.length, 1)
    assert.equal(fakeApi.calls.filter((call) => call.path === PANEL_GENERATE_PATH).length, 1)
  })
})

describe('createPanelTranslationController — existing suggestions and protected commit', () => {
  it('delivers existing open suggestions without needing a configured LLM', async () => {
    const api = createFakeApi({ respond: () => ({ data: [SUGGESTION] }) })
    const { controller, accepted } = buildPanel({ api })

    const result = await controller.loadExistingSuggestions()

    assert.equal(accepted.length, 1)
    assert.equal(accepted[0].proposals[0].reference, SUGGESTION.suggestion_id)
    assert.deepEqual(result.applied, accepted[0].proposals)
    // It never probed availability to decide whether to deliver.
    assert.equal(api.calls.some((c) => c.path === PANEL_STATUS_PATH), false)
  })

  it('maps a written apply result to a written commit', async () => {
    const api = createFakeApi({ respond: (entry) => {
      if (entry.path === PANEL_APPLY_PATH) {
        return {
          data: {
            written: 1,
            skipped: 0,
            invalid: 0,
            results: [{ suggestion_id: SUGGESTION.suggestion_id, status: 'written', reason: null }],
          },
        }
      }
      return { data: null }
    } })
    const { controller, getHandlerSet } = buildPanel({ api })
    controller.registerHandlers()

    const outcome = await getHandlerSet().commitDraft({
      reference: SUGGESTION.suggestion_id,
      value: 'Server',
      field: 'name',
      language: 'de',
    })

    assert.equal(outcome.status, 'written')
    const call = api.calls.find((c) => c.path === PANEL_APPLY_PATH)
    assert.deepEqual(call.body, { items: [{ suggestion_id: SUGGESTION.suggestion_id, value: 'Server' }] })
    assert.equal(call.config.skipRateLimitRetry, true)
    assert.equal(call.config.params.translation_type, 'object_type')
  })

  it('maps a skipped apply result and an invalid one', async () => {
    const make = (status) => createFakeApi({ respond: (entry) => {
      if (entry.path === PANEL_APPLY_PATH) {
        return { data: { written: 0, skipped: status === 'skipped' ? 1 : 0, invalid: status === 'invalid' ? 1 : 0, results: [{ suggestion_id: SUGGESTION.suggestion_id, status, reason: status === 'invalid' ? 'placeholder_mismatch' : null }] } }
      }
      return { data: null }
    } })

    for (const status of ['skipped', 'invalid']) {
      const api = make(status)
      const { controller, getHandlerSet } = buildPanel({ api })
      controller.registerHandlers()
      const outcome = await getHandlerSet().commitDraft({ reference: SUGGESTION.suggestion_id, value: 'x', field: 'name', language: 'de' })
      assert.equal(outcome.status, status)
    }
  })

  it('discards one suggestion and reports failure without throwing', async () => {
    const api = createFakeApi({ respond: (entry) => {
      if (entry.method === 'delete') return { data: { discarded: true } }
      return { data: null }
    } })
    const { controller, getHandlerSet } = buildPanel({ api })
    controller.registerHandlers()

    assert.equal(await getHandlerSet().discardDraft({ reference: SUGGESTION.suggestion_id, field: 'name', language: 'de' }), true)
    const call = api.calls.find((c) => c.method === 'delete')
    assert.equal(call.path, dataDiscardPath(SUGGESTION.suggestion_id))
    assert.equal(call.config.params.entity_id, '22222222-2222-2222-2222-222222222222')

    const failing = createFakeApi({ respond: () => Promise.reject({ response: { status: 500 } }) })
    const second = buildPanel({ api: failing })
    second.controller.registerHandlers()
    assert.equal(await second.getHandlerSet().discardDraft({ reference: 'r', field: 'name', language: 'de' }), false)
  })
})

// --- Task 2: schema run status + start ---------------------------------------

describe('isTerminalOutcome / runOutcomeView', () => {
  it('classifies every outcome as terminal or not', () => {
    for (const outcome of ['finished', 'partial', 'provider_stop', 'cancelled', 'failed']) {
      assert.equal(isTerminalOutcome(outcome), true, outcome)
    }
    assert.equal(isTerminalOutcome('running'), false)
  })

  it('shows queued with no bar when the total is unknown', () => {
    const view = runOutcomeView({ outcome: 'running', attempted: 3, generated: 0, skipped: 0, failed: 0 })
    assert.equal(view.key, 'queued')
    assert.equal(view.determinate, false)
    assert.equal(view.total, null)
    assert.equal(view.processed, 3)
    assert.equal(view.indeterminate, true)
    assert.equal(view.spins, true)
  })

  it('shows determinate progress only when the total is a positive number', () => {
    const view = runOutcomeView({ outcome: 'running', attempted: 18, total: 40 })
    assert.equal(view.key, 'running')
    assert.equal(view.determinate, true)
    assert.equal(view.processed, 18)
    assert.equal(view.total, 40)
    assert.equal(view.indeterminate, false)
    assert.equal(view.spins, true)
  })

  it('spins only a queued or running icon, never a terminal one', () => {
    assert.equal(runOutcomeView({ outcome: 'finished' }).spins, false)
    assert.equal(runOutcomeView({ outcome: 'failed' }).spins, false)
    assert.equal(runOutcomeView({ outcome: 'finished' }).indeterminate, false)
  })

  it('maps every terminal outcome to its icon/tone and counters', () => {
    const finished = runOutcomeView({ outcome: 'finished', attempted: 10, generated: 7, skipped: 3, failed: 0 })
    assert.equal(finished.key, 'finished')
    assert.equal(finished.icon, 'circle-check')
    assert.equal(finished.tone, 'success')
    assert.equal(finished.generated, 7)
    assert.equal(finished.skipped, 3)

    assert.equal(runOutcomeView({ outcome: 'partial' }).icon, 'info')
    assert.equal(runOutcomeView({ outcome: 'cancelled' }).icon, 'info')
    assert.equal(runOutcomeView({ outcome: 'provider_stop' }).tone, 'error')
    assert.equal(runOutcomeView({ outcome: 'provider_stop' }).icon, 'circle-alert')
    assert.equal(runOutcomeView({ outcome: 'failed' }).tone, 'error')
  })
})

function createScheduler() {
  const jobs = []
  let nextId = 1
  const cancelled = []
  return {
    jobs,
    cancelled,
    schedule(fn, ms) {
      const job = { id: nextId++, fn, ms }
      jobs.push(job)
      return job.id
    },
    cancel(id) {
      cancelled.push(id)
    },
    // Run the most recently scheduled job (if any) and return it.
    async runNext() {
      const job = jobs.shift()
      if (!job) return null
      await job.fn()
      return job
    },
  }
}

function buildRunController(overrides = {}) {
  const scheduler = createScheduler()
  const events = []
  const runs = overrides.runs ?? [{ data: { outcome: 'running', attempted: 1, total: 5 } }, { data: { outcome: 'finished', attempted: 5, total: 5, generated: 4, skipped: 1, failed: 0 } }]
  let index = 0
  const api = overrides.api ?? createFakeApi({
    respond: (entry) => {
      if (entry.path === RUNS_PATH || entry.path === 'plugins/ai-translation/ui/runs') {
        const next = runs[Math.min(index, runs.length - 1)]
        index += 1
        if (next instanceof Error) return Promise.reject(next)
        return next
      }
      return { data: null }
    },
  })
  const controller = createRunStatusController({
    api,
    kind: overrides.kind ?? 'schema',
    schemaId: overrides.schemaId ?? '22222222-2222-2222-2222-222222222222',
    targetLanguage: overrides.targetLanguage,
    onEvent: (event) => events.push(event),
    schedule: scheduler.schedule,
    cancel: scheduler.cancel,
  })
  return { controller, api, scheduler, events }
}

describe('createRunStatusController', () => {
  it('recovers the latest run and keeps polling until it is terminal', async () => {
    const { controller, scheduler, events, api } = buildRunController()

    await controller.start()
    assert.equal(events.at(-1).run.outcome, 'running')
    assert.equal(scheduler.jobs.length, 1)
    assert.equal(scheduler.jobs[0].ms, RUN_POLL_MS)
    assert.equal(api.calls[0].path, RUNS_PATH)
    assert.equal(api.calls[0].config.params.schema_id, '22222222-2222-2222-2222-222222222222')

    await scheduler.runNext()
    assert.equal(events.at(-1).run.outcome, 'finished')
    // Terminal: no further poll scheduled.
    assert.equal(scheduler.jobs.length, 0)
  })

  it('reports no run (404) as a null history without an error', async () => {
    const api = createFakeApi({ respond: () => Promise.reject({ response: { status: 404 } }) })
    const { controller, events, scheduler } = buildRunController({ api })

    await controller.start()
    assert.deepEqual(events.at(-1), { type: 'run', run: null })
    assert.equal(events.some((e) => e.type === 'run_error'), false)
    assert.equal(api.calls.length, 1)
    assert.equal(scheduler.jobs.length, 0)
    assert.equal(controller.isIdle(), true)
  })

  it('re-enters idle after every start while no run exists', async () => {
    const api = createFakeApi({ respond: () => Promise.reject({ response: { status: 404 } }) })
    const { controller, scheduler, events } = buildRunController({ api })

    await controller.start()
    await controller.start()

    assert.equal(api.calls.length, 2)
    assert.equal(scheduler.jobs.length, 0)
    assert.equal(controller.isIdle(), true)
    assert.deepEqual(events.at(-1), { type: 'run', run: null })
  })

  it('treats an empty 200 answer like no run', async () => {
    const { controller, scheduler, events, api } = buildRunController({ runs: [{ data: null }] })

    await controller.start()

    assert.equal(api.calls.length, 1)
    assert.equal(scheduler.jobs.length, 0)
    assert.equal(controller.isIdle(), true)
    assert.deepEqual(events.at(-1), { type: 'run', run: null })
  })

  it('retires the previous poll handle when a start runs again', async () => {
    const { controller, scheduler, api } = buildRunController({
      runs: [
        { data: { outcome: 'running', attempted: 1, total: 5 } },
        { data: { outcome: 'running', attempted: 2, total: 5 } },
      ],
    })
    const liveJobs = () => scheduler.jobs.filter((job) => !scheduler.cancelled.includes(job.id)).length

    await controller.start()
    assert.equal(liveJobs(), 1)

    await controller.start()
    assert.equal(liveJobs(), 1)
    assert.deepEqual(scheduler.cancelled, [1])
    assert.equal(api.calls.length, 2)
  })

  it('stops polling when permission is lost', async () => {
    const api = createFakeApi({ respond: () => Promise.reject({ response: { status: 403 } }) })
    const { controller, scheduler, events } = buildRunController({ api })

    await controller.start()
    assert.equal(events.some((e) => e.type === 'run_error' && e.code === 'permission'), true)
    assert.equal(scheduler.jobs.length, 0)
  })

  it('keeps waiting for a user-started run until the worker creates it', async () => {
    const notFound = () => Object.assign(new Error('no run'), { response: { status: 404 } })
    const { controller, scheduler, events, api } = buildRunController({
      runs: [notFound(), notFound(), { data: { outcome: 'running', attempted: 0, total: 5 } }],
    })

    await controller.start({ awaitRun: true })
    assert.equal(api.calls.length, 1)
    assert.equal(events.at(-1).run, null)
    assert.equal(scheduler.jobs.length, 1)

    await scheduler.runNext()
    assert.equal(api.calls.length, 2)
    assert.equal(events.at(-1).run, null)
    assert.equal(scheduler.jobs.length, 1)

    await scheduler.runNext()
    assert.equal(api.calls.length, 3)
    assert.equal(events.at(-1).run.outcome, 'running')
    assert.equal(scheduler.jobs.length, 1)
  })

  it('stops waiting once the post-start grace answers are used up', async () => {
    assert.equal(RUN_START_GRACE_POLLS, 5)
    const api = createFakeApi({ respond: () => Promise.reject({ response: { status: 404 } }) })
    const { controller, scheduler } = buildRunController({ api })

    await controller.start({ awaitRun: true })
    assert.equal(scheduler.jobs.length, 1)

    // Five 404 answers in total (the start's own plus four polls) keep waiting.
    for (let poll = 0; poll < 4; poll += 1) {
      assert.equal(scheduler.jobs.length, 1)
      await scheduler.runNext()
    }
    assert.equal(api.calls.length, 5)
    assert.equal(controller.isIdle(), false)

    // The sixth consecutive 404 parks the controller.
    await scheduler.runNext()
    assert.equal(api.calls.length, 6)
    assert.equal(scheduler.jobs.length, 0)
    assert.equal(controller.isIdle(), true)
  })

  it('does not react to an older run while the started task is pending', async () => {
    const { controller, scheduler, events, api } = buildRunController({
      runs: [
        { data: { task_id: 'old', outcome: 'finished' } },
        { data: { task_id: 'new', outcome: 'running', attempted: 0, total: 5 } },
      ],
    })

    await controller.start({ awaitRun: true, taskId: 'new' })
    assert.equal(api.calls.length, 1)
    // A confirmed task-id start drops whatever was on screen before the first
    // request: exactly one event, its run is null.
    assert.equal(events.length, 1)
    assert.deepEqual(events[0], { type: 'run', run: null })
    assert.equal(events.some((event) => event.run?.task_id === 'old'), false)
    assert.equal(scheduler.jobs.length, 1)

    await scheduler.runNext()
    assert.equal(events.at(-1).run.task_id, 'new')
    assert.equal(scheduler.jobs.length, 1)
  })

  it('still reports an older finished run on mount', async () => {
    const { controller, scheduler, events } = buildRunController({
      runs: [{ data: { task_id: 'old', outcome: 'finished' } }],
    })

    await controller.start()
    assert.equal(events.at(-1).run.task_id, 'old')
    assert.equal(scheduler.jobs.length, 0)
  })

  it('re-checks once on resume and keeps polling when a run exists', async () => {
    const { controller, scheduler, events, api } = buildRunController({
      runs: [
        Object.assign(new Error('no run'), { response: { status: 404 } }),
        { data: { outcome: 'running', attempted: 1, total: 5 } },
      ],
    })

    await controller.start()
    assert.equal(controller.isIdle(), true)

    await controller.resume()
    assert.equal(api.calls.length, 2)
    assert.equal(events.at(-1).run.outcome, 'running')
    assert.equal(scheduler.jobs.length, 1)
    assert.equal(scheduler.jobs[0].ms, RUN_POLL_MS)
  })

  it('stays idle on resume while no run exists', async () => {
    const api = createFakeApi({ respond: () => Promise.reject({ response: { status: 404 } }) })
    const { controller, scheduler } = buildRunController({ api })

    await controller.start()
    await controller.resume()

    assert.equal(api.calls.length, 2)
    assert.equal(controller.isIdle(), true)
    assert.equal(scheduler.jobs.length, 0)
  })

  it('sends nothing on resume while polling or after stop', async () => {
    const { controller, api } = buildRunController()

    await controller.start()
    const calls = api.calls.length
    await controller.resume()
    assert.equal(api.calls.length, calls)

    controller.stop()
    await controller.resume()
    assert.equal(api.calls.length, calls)
  })

  it('ignores a concurrent resume while a probe is in flight', async () => {
    const gate = deferred()
    let answered = 0
    const api = createFakeApi({
      respond: () => {
        answered += 1
        if (answered === 1) return Promise.reject({ response: { status: 404 } })
        return gate.promise
      },
    })
    const { controller, scheduler } = buildRunController({ api })

    await controller.start()
    assert.equal(controller.isIdle(), true)

    const first = controller.resume()
    const second = await controller.resume()
    assert.equal(second, null)
    assert.equal(api.calls.length, 2)

    gate.resolve({ data: { outcome: 'running', attempted: 0, total: 5 } })
    await first
    assert.equal(scheduler.jobs.length, 1)
  })

  it('re-checks an idle poller when the tab becomes visible or focused', async () => {
    const api = createFakeApi({ respond: () => Promise.reject({ response: { status: 404 } }) })
    const { controller, scheduler } = buildRunController({ api })
    await controller.start()
    assert.equal(controller.isIdle(), true)

    const doc = createFakeDoc('hidden')
    const win = createFakeWin()
    const unbind = bindResumeOnVisible(controller, { doc, win })
    assert.equal(typeof unbind, 'function')

    const afterMount = api.calls.length
    doc.emit('visibilitychange')
    await flush()
    assert.equal(api.calls.length, afterMount)

    doc.visibilityState = 'visible'
    doc.emit('visibilitychange')
    await flush()
    assert.equal(api.calls.length, afterMount + 1)

    win.emit('focus')
    await flush()
    assert.equal(api.calls.length, afterMount + 2)

    unbind()
    doc.emit('visibilitychange')
    win.emit('focus')
    await flush()
    assert.equal(api.calls.length, afterMount + 2)
    assert.equal(scheduler.jobs.length, 0)
  })

  it('returns a callable no-op binding without a controller or listeners', () => {
    assert.equal(typeof bindResumeOnVisible(null), 'function')
    bindResumeOnVisible(null)()
    bindResumeOnVisible(undefined, {})()
    bindResumeOnVisible({ resume: () => Promise.resolve(null) }, { doc: {} })()
    bindResumeOnVisible({ resume: () => Promise.resolve(null) }, { doc: createFakeDoc(), win: {} })()
  })

  it('shares the idle behaviour on the ui run surface', async () => {
    const api = createFakeApi({ respond: () => Promise.reject({ response: { status: 404 } }) })
    const { controller, scheduler } = buildRunController({ api, kind: 'ui', targetLanguage: 'de' })

    await controller.start()

    assert.equal(api.calls[0].path, 'plugins/ai-translation/ui/runs')
    assert.equal(api.calls[0].config.params.target_language, 'de')
    assert.equal(scheduler.jobs.length, 0)
    assert.equal(controller.isIdle(), true)
  })

  it('never overlaps requests and stops on demand', async () => {
    const gate = deferred()
    const api = createFakeApi({ respond: (entry) => (entry.path === RUNS_PATH ? gate.promise : { data: null }) })
    const { controller, scheduler } = buildRunController({ api })

    const pending = controller.start()
    // A tick fired while the first request is still in flight must not send again.
    await controller.load()
    assert.equal(api.calls.length, 1)

    controller.stop()
    gate.resolve({ data: { outcome: 'running' } })
    await pending
    assert.equal(scheduler.jobs.length, 0)
  })

  it('keeps polling after a confirmed start until the run row appears', async () => {
    const notFound = () => Object.assign(new Error('no run'), { response: { status: 404 } })
    const api = createFakeApi({ respond: () => Promise.reject(notFound()) })
    const { controller, scheduler } = buildRunController({ api })

    await controller.start({ awaitRun: true, taskId: 'new' })
    assert.equal(controller.isIdle(), false)
    assert.equal(scheduler.jobs.length, 1)

    // More than the five grace answers: a task-id start keeps polling.
    for (let poll = 0; poll < 8; poll += 1) {
      assert.equal(scheduler.jobs.length, 1, `poll ${poll}`)
      await scheduler.runNext()
      assert.equal(controller.isIdle(), false, `poll ${poll}`)
    }
    assert.equal(api.calls.length, 9)
    assert.equal(scheduler.jobs.length, 1)
  })

  it('replaces a previous terminal run on a confirmed start', async () => {
    const oldRow = { data: { task_id: 'old', outcome: 'finished' } }
    const runs = [
      ...Array.from({ length: 8 }, () => oldRow),
      { data: { task_id: 'new', outcome: 'finished', generated: 2 } },
    ]
    const { controller, scheduler, events, api } = buildRunController({ runs })

    // The mount load parks on the previous finished run.
    await controller.start()
    assert.equal(events.at(-1).run.task_id, 'old')
    assert.equal(scheduler.jobs.length, 0)

    await controller.start({ awaitRun: true, taskId: 'new' })
    // The previous run leaves at once and is never announced as the started one.
    assert.deepEqual(events.at(-1), { type: 'run', run: null })
    assert.equal(controller.terminal(), false)
    const eventsAfterStart = events.length

    // Six more answers still return the old row; the poller stays live and the
    // old row is never re-emitted.
    for (let poll = 0; poll < 6; poll += 1) {
      assert.equal(scheduler.jobs.length, 1, `poll ${poll}`)
      await scheduler.runNext()
      assert.equal(controller.terminal(), false, `poll ${poll}`)
      assert.equal(events.slice(eventsAfterStart).some((event) => event.run?.task_id === 'old'), false, `poll ${poll}`)
    }
    assert.equal(api.calls.length, 8)

    await scheduler.runNext()
    assert.equal(events.at(-1).run.task_id, 'new')
    assert.equal(scheduler.jobs.length, 0)
  })

  it('ignores a foreign row past the grace window while the started task is awaited', async () => {
    const notFound = () => Object.assign(new Error('no run'), { response: { status: 404 } })
    const runs = [notFound(), notFound(), notFound(), notFound(), notFound(), notFound(), { data: { task_id: 'other', outcome: 'running', total: 3 } }, { data: { task_id: 'new', outcome: 'running', total: 3 } }]
    const { controller, scheduler, events } = buildRunController({ runs })

    await controller.start({ awaitRun: true, taskId: 'new' })
    for (let poll = 0; poll < 5; poll += 1) await scheduler.runNext()

    // The grace window is spent, but a foreign row is still not ours.
    await scheduler.runNext()
    assert.equal(events.some((event) => event.run?.task_id === 'other'), false)
    assert.equal(controller.terminal(), false)
    assert.equal(scheduler.jobs.length, 1)

    await scheduler.runNext()
    assert.equal(events.at(-1).run.task_id, 'new')
    assert.equal(scheduler.jobs.length, 1)
  })

  it('parks an idle mount exactly as before', async () => {
    const api = createFakeApi({ respond: () => Promise.reject({ response: { status: 404 } }) })
    const { controller, scheduler, events } = buildRunController({ api })

    await controller.start()
    assert.equal(controller.isIdle(), true)
    assert.equal(scheduler.jobs.length, 0)
    assert.deepEqual(events, [{ type: 'run', run: null }])
  })
})

describe('createSchemaTranslationController', () => {
  it('starts a schema task through the real POST /tasks gate', async () => {
    const api = createFakeApi({ respond: (entry) => (entry.path === TASKS_PATH ? { data: { id: 'task-1' } } : { data: null }) })
    const controller = createSchemaTranslationController({ api, schemaId: '22222222-2222-2222-2222-222222222222' })

    const result = await controller.start()
    assert.equal(result.ok, true)
    const call = api.calls[0]
    assert.equal(call.method, 'post')
    assert.equal(call.path, TASKS_PATH)
    assert.deepEqual(call.body, {
      tasktype: SCHEMA_TASK_TYPE,
      schema_id: '22222222-2222-2222-2222-222222222222',
      plugin_parameters: { max_items: 100 },
      current_step: null,
    })
  })

  it('maps a 409 conflict and a 403 permission to typed outcomes', async () => {
    const conflictApi = createFakeApi({ respond: () => Promise.reject({ response: { status: 409, data: { detail: { code: 'already_running' } } } }) })
    const conflict = await createSchemaTranslationController({ api: conflictApi, schemaId: 's' }).start()
    assert.equal(conflict.reason, 'error')
    assert.equal(conflict.code, 'already_running')

    const deniedApi = createFakeApi({ respond: () => Promise.reject({ response: { status: 403 } }) })
    const denied = await createSchemaTranslationController({ api: deniedApi, schemaId: 's' }).start()
    assert.equal(denied.code, 'permission')
  })

  it('sends the selected kinds in canonical order and the chosen max_items step', async () => {
    const api = createFakeApi({ respond: () => ({ data: { id: 'task-1' } }) })
    const controller = createSchemaTranslationController({ api, schemaId: 's' })

    const result = await controller.start({ translationTypes: ['status', 'object_type'], maxItems: 200 })
    assert.equal(result.ok, true)
    assert.deepEqual(api.calls[0].body.plugin_parameters, {
      translation_types: ['object_type', 'status'],
      max_items: 200,
    })

    await createSchemaTranslationController({ api, schemaId: 's' }).start({ maxItems: 500 })
    assert.deepEqual(api.calls[1].body.plugin_parameters, { max_items: 500 })
  })

  it('carries the captured schema scope so a late answer can be ignored', async () => {
    const api = createFakeApi({ respond: () => ({ data: { id: 'task-1' } }) })
    const controller = createSchemaTranslationController({ api, schemaId: 'schema-a' })

    const result = await controller.start()
    assert.deepEqual(result.scope, { schemaId: 'schema-a' })
    assert.equal(isStartSuperseded(result.scope, { schemaId: 'schema-a' }), false)
    assert.equal(isStartSuperseded(result.scope, { schemaId: 'schema-b' }), true)
  })

  it('refuses an empty selection without any API call', async () => {
    const api = createFakeApi({ respond: () => ({ data: { id: 'task-1' } }) })
    const controller = createSchemaTranslationController({ api, schemaId: 's' })

    const result = await controller.start({ translationTypes: [] })
    assert.deepEqual(result, { ok: false, reason: 'invalid' })
    assert.equal(api.calls.length, 0)
  })
})

describe('runHintState — the two-minute worker/stall hint', () => {
  const queued = (processed = 0) => ({ key: 'queued', processed, total: null })
  const running = (processed = 4) => ({ key: 'running', processed, total: 10 })

  it('waits for the full two minutes before a worker hint', () => {
    assert.equal(WORKER_HINT_MS, 120000)
    // Both queued variants: the row is missing, or nothing was processed yet.
    assert.equal(runHintState({ view: queued(), hasRunRow: false, queuedSinceMs: 0, nowMs: 119999 }), null)
    assert.equal(runHintState({ view: queued(), hasRunRow: false, queuedSinceMs: 0, nowMs: 120000 }), 'waiting_worker')
    assert.equal(runHintState({ view: queued(0), hasRunRow: true, queuedSinceMs: 0, nowMs: 119999 }), null)
    assert.equal(runHintState({ view: queued(0), hasRunRow: true, queuedSinceMs: 0, nowMs: 120000 }), 'waiting_worker')
  })

  it('never calls a progressing queued run "waiting for a worker"', () => {
    assert.equal(runHintState({ view: queued(2), hasRunRow: true, queuedSinceMs: 0, lastProgressAtMs: 0, nowMs: 119999 }), null)
    assert.equal(runHintState({ view: queued(2), hasRunRow: true, queuedSinceMs: 0, lastProgressAtMs: 0, nowMs: 120000 }), 'stalled')
  })

  it('stalls a running run after two minutes without a progress change', () => {
    assert.equal(runHintState({ view: running(), hasRunRow: true, lastProgressAtMs: 1000, nowMs: 120999 }), null)
    assert.equal(runHintState({ view: running(), hasRunRow: true, lastProgressAtMs: 1000, nowMs: 121000 }), 'stalled')
  })

  it('shows no stall right after a progress change and nothing outside queued/running', () => {
    assert.equal(runHintState({ view: running(), hasRunRow: true, lastProgressAtMs: 119000, nowMs: 119005 }), null)
    assert.equal(runHintState({ view: { key: 'finished', processed: 9 }, lastProgressAtMs: 0, nowMs: 999999 }), null)
    assert.equal(runHintState({}), null)
    // A missing clock never invents a hint.
    assert.equal(runHintState({ view: queued(), hasRunRow: false }), null)
  })
})

describe('runBlockState — visibility and dismissibility', () => {
  const finished = { key: 'finished', taskId: 'task-1', generated: 3 }
  const running = { key: 'running', taskId: 'task-1', processed: 2 }
  const queued = { key: 'queued', taskId: 'task-1', processed: 0 }

  it('always shows a non-terminal run and never makes it hideable', () => {
    assert.deepEqual(runBlockState(queued), { visible: true, dismissible: false })
    assert.deepEqual(runBlockState(running), { visible: true, dismissible: false })
  })

  it('derives a mount-time finished run from the counter state', () => {
    // Ready + 0 open: hidden; ready + >0: visible and hideable.
    assert.deepEqual(runBlockState(finished, { counterState: 'ready', openCount: 0 }), { visible: false, dismissible: true })
    assert.deepEqual(runBlockState(finished, { counterState: 'ready', openCount: 3 }), { visible: true, dismissible: true })
    // A failed read still shows it; while loading it is not flashed.
    assert.deepEqual(runBlockState(finished, { counterState: 'error', openCount: null }), { visible: true, dismissible: true })
    assert.deepEqual(runBlockState(finished, { counterState: 'loading', openCount: null }), { visible: false, dismissible: false })
  })

  it('hides a dismissed finished run and keeps a watched one visible', () => {
    assert.deepEqual(
      runBlockState(finished, { counterState: 'ready', openCount: 3, dismissedTaskId: 'task-1' }),
      { visible: false, dismissible: true },
    )
    assert.deepEqual(
      runBlockState(finished, { counterState: 'ready', openCount: 0, dismissedTaskId: 'other' }),
      { visible: false, dismissible: true },
    )
    // Watched wins over a clean zero: the user just saw it finish.
    assert.deepEqual(runBlockState(finished, { counterState: 'ready', openCount: 0, watched: true }), { visible: true, dismissible: true })
  })

  it('never makes another terminal outcome dismissible', () => {
    for (const key of ['partial', 'provider_stop', 'cancelled', 'failed']) {
      assert.deepEqual(runBlockState({ key, taskId: 'task-1' }, { counterState: 'ready', openCount: 0 }), {
        visible: true,
        dismissible: false,
      })
    }
  })
})

describe('buildStartConfirmCopy', () => {
  const fallbackTranslate = (key, fallback) => fallback

  it('composes the schema message from whole sentences with the limit', () => {
    const copy = buildStartConfirmCopy({ surface: 'schema', limit: 200, t: fallbackTranslate })
    assert.equal(copy.title, 'Translate this schema with AI?')
    assert.equal(copy.confirmLabel, 'Start translation')
    assert.equal(
      copy.message,
      'The translation runs as a background task and takes a few minutes. It covers the selected kinds in every enabled target language, at most 200 items.\n\n' +
        'The result is suggestions for you to review. Nothing is saved automatically, and you can leave this page while it runs.',
    )
  })

  it('picks one/other/capped/unknown by the eligible count and the chosen limit', () => {
    const one = buildStartConfirmCopy({ surface: 'admin', eligibleTotal: 1, limit: 100, t: fallbackTranslate })
    assert.equal(one.title, 'Translate the missing texts with AI?')
    assert.match(one.message, /This run covers 1 missing text in this filter\./)

    const other = buildStartConfirmCopy({ surface: 'admin', eligibleTotal: 7, limit: 100, t: fallbackTranslate })
    assert.match(other.message, /This run covers 7 missing texts in this filter\./)

    const capped = buildStartConfirmCopy({ surface: 'admin', eligibleTotal: 337, limit: 200, t: fallbackTranslate })
    assert.match(capped.message, /This run covers 200 of the 337 missing texts in this filter\. Start another run for the rest\./)

    const cappedAtDefault = buildStartConfirmCopy({ surface: 'admin', eligibleTotal: 137, t: fallbackTranslate })
    assert.match(cappedAtDefault.message, /This run covers 100 of the 137 missing texts in this filter\./)

    for (const unknown of [null, undefined, NaN, 0, -3]) {
      const copy = buildStartConfirmCopy({ surface: 'admin', eligibleTotal: unknown, limit: 500, t: fallbackTranslate })
      assert.match(copy.message, /This run covers the missing texts in this filter, up to 500 per run\./)
      assert.equal(copy.message.includes('{{'), false)
    }
  })

  it('fills placeholders without the host module', () => {
    const seen = []
    const t = (key, fallback) => {
      seen.push([key, fallback])
      return fallback
    }
    const copy = buildStartConfirmCopy({ surface: 'admin', eligibleTotal: 42, limit: 100, t })
    assert.ok(seen.some(([key]) => key === 'start.confirm.admin.scope.other'))
    assert.match(copy.message, /42 missing texts/)
    assert.equal(copy.message.includes('{{count}}'), false)
    // No translator still yields safe English copy.
    const safe = buildStartConfirmCopy({ surface: 'schema' })
    assert.match(safe.message, /background task/)
  })
})

describe('isStartSuperseded', () => {
  it('compares exactly the schema id and the language, as strings', () => {
    assert.equal(isStartSuperseded({ schemaId: 12 }, { schemaId: '12' }), false)
    assert.equal(isStartSuperseded({ language: 'de' }, { language: 'de' }), false)
    assert.equal(isStartSuperseded({ schemaId: 12, language: 'de' }, { schemaId: '12', language: 'de' }), false)
    assert.equal(isStartSuperseded({ schemaId: 12 }, { schemaId: 13 }), true)
    assert.equal(isStartSuperseded({ language: 'de' }, { language: 'fr' }), true)
  })

  it('treats a missing captured scope as no evidence and a missing live scope as superseded', () => {
    assert.equal(isStartSuperseded(undefined, { schemaId: 1 }), false)
    assert.equal(isStartSuperseded(null, { language: 'de' }), false)
    assert.equal(isStartSuperseded({ schemaId: 1 }, null), true)
    assert.equal(isStartSuperseded({}, {}), false)
  })
})

describe('schema kind selection', () => {
  it('normalizes to known kinds in canonical order', () => {
    assert.deepEqual(normalizeTranslationTypes(['status', 'object_type', 'status', 'bogus']), [
      'object_type',
      'status',
    ])
    assert.deepEqual(normalizeTranslationTypes('status'), [])
    assert.deepEqual(normalizeTranslationTypes(undefined), [])
    assert.deepEqual(SCHEMA_TRANSLATION_TYPES, [
      'object_type',
      'object_type_attribute',
      'select_option',
      'object_value',
      'status',
      'reference_type',
    ])
  })

  it('sums only the selected rows and reports what a run would request', () => {
    const items = [
      { translation_type: 'object_type', missing: 9, waiting: 4 },
      { translation_type: 'status', missing: 3, waiting: 1 },
      { translation_type: 'reference_type', missing: 2, waiting: 2 },
      { translation_type: 'bogus', missing: 100, waiting: 0 },
    ]
    assert.deepEqual(summarizeSchemaCandidates(items, ['status', 'reference_type']), {
      missing: 5,
      waiting: 3,
      requestable: 2,
      truncated: false,
    })
    assert.deepEqual(summarizeSchemaCandidates(items, ['object_type']), {
      missing: 9,
      waiting: 4,
      requestable: 5,
      truncated: false,
    })
    assert.deepEqual(summarizeSchemaCandidates(items, ['object_type'], true), {
      missing: 9,
      waiting: 4,
      requestable: 5,
      truncated: true,
    })
    assert.equal(summarizeSchemaCandidates(null, ['status']), null)
  })

  it('ignores negative and non-numeric counts', () => {
    const items = [
      { translation_type: 'status', missing: -4, waiting: 'x' },
      { translation_type: 'status', missing: 2, waiting: 5 },
    ]
    assert.deepEqual(summarizeSchemaCandidates(items, ['status']), {
      missing: 2,
      waiting: 5,
      requestable: 0,
      truncated: false,
    })
  })

  it('presents an exact count or honest at-least lower bound', () => {
    assert.deepEqual(schemaMissingDisplay({ missing: 0, truncated: false }), {
      key: 'schema.missing.none',
      count: 0,
    })
    assert.deepEqual(schemaMissingDisplay({ missing: 1, truncated: false }), {
      key: 'schema.missing.one',
      count: 1,
    })
    assert.deepEqual(schemaMissingDisplay({ missing: 7, truncated: false }), {
      key: 'schema.missing.other',
      count: 7,
    })
    assert.deepEqual(schemaMissingDisplay({ missing: 137, truncated: true }), {
      key: 'schema.missing.at_least',
      count: 137,
    })
    assert.equal(schemaMissingDisplay(null), null)
  })

  it('blocks an empty selection and a fully waiting selection only', () => {
    assert.equal(schemaStartBlock({ selected: [], summary: null }), 'none_selected')
    assert.equal(
      schemaStartBlock({ selected: ['status'], summary: { requestable: 0 } }),
      'nothing_missing',
    )
    assert.equal(schemaStartBlock({ selected: ['status'], summary: null }), null)
    assert.equal(
      schemaStartBlock({ selected: ['status'], summary: { requestable: 2 } }),
      null,
    )
  })

  it('offers exactly the four limit steps with 100 as default', () => {
    assert.deepEqual(RUN_LIMIT_OPTIONS, [100, 200, 500, 1000])
    assert.equal(DEFAULT_RUN_LIMIT, 100)
  })

  it('builds a repeated translation_types query without the bracketed array form', () => {
    const params = schemaCandidatesQuery({
      schemaId: 'schema-1',
      limit: 200,
      translationTypes: ['status', 'object_value'],
    })
    assert.equal(params.get('schema_id'), 'schema-1')
    assert.equal(params.get('limit'), '200')
    assert.deepEqual(params.getAll('translation_types'), ['object_value', 'status'])
    assert.equal(params.toString().includes('[]'), false)
    const raw = params.toString().split('&').filter((pair) => pair.startsWith('translation_types='))
    assert.equal(raw.length, 2)
  })

  it('loads the candidate rows for one schema and fails softly', async () => {
    const items = [{ translation_type: 'status', missing: 1, waiting: 0 }]
    const api = createFakeApi({
      respond: () => ({ data: { items, truncated: true, limit: 200 } }),
    })

    const loaded = await loadSchemaCandidates({
      api,
      schemaId: 'schema-1',
      limit: 200,
      translationTypes: ['status'],
    })
    assert.deepEqual(loaded, { ok: true, items, truncated: true, limit: 200 })
    assert.equal(api.calls[0].method, 'get')
    assert.equal(api.calls[0].path, SCHEMA_CANDIDATES_PATH)
    assert.ok(api.calls[0].config.params instanceof URLSearchParams)
    assert.equal(api.calls[0].config.params.get('schema_id'), 'schema-1')
    assert.equal(api.calls[0].config.params.get('limit'), '200')
    assert.deepEqual(api.calls[0].config.params.getAll('translation_types'), ['status'])

    const failing = createFakeApi({ respond: () => Promise.reject({ response: { status: 403 } }) })
    assert.deepEqual(
      await loadSchemaCandidates({ api: failing, schemaId: 'schema-1', limit: 100 }),
      { ok: false, items: null, truncated: false, limit: 100 },
    )
  })

  it('shares one in-flight request per key and asks again after it settles', async () => {
    const gate = deferred()
    const api = createFakeApi({
      respond: (entry) => {
        if (entry.path === SCHEMA_CANDIDATES_PATH) return gate.promise
        return { data: null }
      },
    })
    const first = loadSchemaCandidates({
      api,
      schemaId: 'schema-1',
      limit: 200,
      translationTypes: ['status', 'object_type'],
    })
    const second = loadSchemaCandidates({
      api,
      schemaId: 'schema-1',
      limit: 200,
      translationTypes: ['object_type', 'status'],
    })
    assert.equal(api.calls.length, 1)

    const differentLimit = loadSchemaCandidates({
      api,
      schemaId: 'schema-1',
      limit: 500,
      translationTypes: ['status', 'object_type'],
    })
    assert.equal(api.calls.length, 2)

    gate.resolve({ data: { items: [], truncated: false, limit: 200 } })
    const [a, b, c] = await Promise.all([first, second, differentLimit])
    assert.deepEqual(a, { ok: true, items: [], truncated: false, limit: 200 })
    assert.deepEqual(b, a)
    assert.equal(c.ok, true)

    await loadSchemaCandidates({
      api,
      schemaId: 'schema-1',
      limit: 200,
      translationTypes: ['status', 'object_type'],
    })
    assert.equal(api.calls.length, 3)
  })

  it('shares a failed request as ok:false with both callers and without a schema id skips the map', async () => {
    const gate = deferred()
    const api = createFakeApi({
      respond: (entry) => {
        if (entry.path === SCHEMA_CANDIDATES_PATH) return gate.promise
        return { data: null }
      },
    })
    const first = loadSchemaCandidates({ api, schemaId: 'schema-1', limit: 100, translationTypes: ['status'] })
    const second = loadSchemaCandidates({ api, schemaId: 'schema-1', limit: 100, translationTypes: ['status'] })
    gate.reject({ response: { status: 500 } })
    const [a, b] = await Promise.all([first, second])
    assert.equal(a.ok, false)
    assert.equal(b.ok, false)
    assert.equal(api.calls.length, 1)

    const noId = createFakeApi({ respond: () => ({ data: { items: [], truncated: false, limit: 100 } }) })
    await Promise.all([
      loadSchemaCandidates({ api: noId, limit: 100, translationTypes: ['status'] }),
      loadSchemaCandidates({ api: noId, limit: 100, translationTypes: ['status'] }),
    ])
    assert.equal(noId.calls.length, 2)
  })
})

describe('statusParamsFor', () => {
  it('builds the status query only when both entity type and id exist', () => {
    assert.deepEqual(statusParamsFor('object_type', 'e-1'), {
      translation_type: 'object_type',
      entity_id: 'e-1',
    })
    assert.equal(statusParamsFor('object_type', null), null)
    assert.equal(statusParamsFor('object_type', undefined), null)
    assert.equal(statusParamsFor('object_type', ''), null)
    assert.equal(statusParamsFor('', 'e-1'), null)
  })
})

// --- Task 3: UI language runs + explicit review/apply ------------------------

const UI_SUGGESTION = {
  suggestion_id: '33333333-3333-3333-3333-333333333333',
  key: 'nav.settings',
  namespace: 'nav',
  proposed_text: 'Einstellungen',
  source_text: 'Settings',
  status: 'pending',
}

describe('normalizeUiParams', () => {
  it('normalizes the current language/filter into the strict language/filter shape', () => {
    const params = normalizeUiParams({
      language: ' DE ',
      namespace: 'nav',
      namespaceIsNull: false,
      search: '  key  ',
    })
    assert.deepEqual(params, {
      target_language: 'de',
      namespace: 'nav',
      namespace_is_null: false,
      q: 'key',
    })
  })

  it('maps empty namespace/search to null and never contradicts namespace_is_null', () => {
    assert.deepEqual(
      normalizeUiParams({ language: 'fr', namespace: '', namespaceIsNull: true, search: '' }),
      { target_language: 'fr', namespace: null, namespace_is_null: true, q: null },
    )
    // A set namespace forces namespace_is_null false (the strict contradiction guard).
    assert.equal(
      normalizeUiParams({ language: 'fr', namespace: 'nav', namespaceIsNull: true }).namespace_is_null,
      false,
    )
  })

  it('ignores the only-missing checkbox so it never changes eligibility', () => {
    const withFlag = normalizeUiParams({ language: 'de', onlyMissing: true })
    const without = normalizeUiParams({ language: 'de' })
    assert.deepEqual(withFlag, without)
    assert.equal('only_missing' in withFlag, false)
  })
})

describe('classifyEligibility', () => {
  it('distinguishes nothing-missing from missing-but-not-eligible', () => {
    assert.equal(classifyEligibility({ eligible_total: 0, missing_total: 0 }).state, 'none_missing')
    assert.equal(classifyEligibility({ eligible_total: 0, missing_total: 7 }).state, 'missing_not_eligible')
    assert.equal(classifyEligibility({ eligible_total: 4, missing_total: 9 }).state, 'eligible')
  })

  it('flags a count above the chosen run limit without starting the next block', () => {
    const result = classifyEligibility({ eligible_total: 137, missing_total: 137, has_more: true })
    assert.equal(result.overCap, true)
    assert.equal(result.eligibleTotal, 137)
    assert.equal(result.hasMore, true)

    assert.equal(
      classifyEligibility({ eligible_total: 137, missing_total: 137 }, 200).overCap,
      false,
    )
    assert.equal(
      classifyEligibility({ eligible_total: 250, missing_total: 250 }, 200).overCap,
      true,
    )
  })
})

describe('uiPresent — side-effect free predicate', () => {
  it('is absent in the authored English source language without a request', async () => {
    const api = createFakeApi({ respond: () => ({ data: { available: true, open_count: 5 } }) })
    assert.equal(await uiPresent({ api, language: 'en' }), false)
    assert.equal(api.calls.length, 0)
  })

  it('is present with a configured LLM even with no open suggestions', async () => {
    const api = createFakeApi({ respond: () => ({ data: { available: true, open_count: 0 } }) })
    assert.equal(await uiPresent({ api, language: 'de' }), true)
    assert.equal(api.calls[0].path, UI_STATUS_PATH)
  })

  it('is present for readable open suggestions without an LLM and fails closed', async () => {
    const readable = createFakeApi({ respond: () => ({ data: { available: false, open_count: 2 } }) })
    assert.equal(await uiPresent({ api: readable, language: 'de' }), true)

    const failing = createFakeApi({ respond: () => Promise.reject({ response: { status: 500 } }) })
    assert.equal(await uiPresent({ api: failing, language: 'de' }), false)
  })
})

describe('reconcileApplyOutcome', () => {
  it('classifies a confirmed block result with its counters', () => {
    const view = reconcileApplyOutcome({
      response: { data: { written: 2, skipped: 1, invalid: 0, results: [] } },
    })
    assert.equal(view.status, 'confirmed')
    assert.equal(view.written, 2)
    assert.equal(view.skipped, 1)
  })

  it('separates a confirmed rejection from an unknown transport outcome', () => {
    assert.equal(
      reconcileApplyOutcome({ error: { response: { status: 409, data: { detail: { code: 'transaction_failed' } } } } }).status,
      'rejected',
    )
    assert.equal(
      reconcileApplyOutcome({ error: { response: { status: 503, data: { detail: { code: 'outcome_unknown' } } } } }).status,
      'unknown',
    )
    assert.equal(reconcileApplyOutcome({ error: { code: 'ERR_NETWORK' } }).status, 'unknown')
  })
})

function buildUiController(overrides = {}) {
  const api = overrides.api ?? createFakeApi({
    respond: (entry) => {
      if (entry.path === UI_CANDIDATES_PATH) {
        return { data: { items: [], eligible_total: 3, missing_total: 5, has_more: false } }
      }
      if (entry.path === UI_SUGGESTIONS_PATH) return { data: { items: [UI_SUGGESTION], total: 1 } }
      if (entry.path === TASKS_PATH) return { data: { id: 'task-1' } }
      return { data: null }
    },
  })
  const events = []
  const published = []
  const scheduler = createScheduler()
  let filters = overrides.filters ?? { language: 'de', namespace: undefined, namespaceIsNull: false, search: '' }
  let scopeRevision = overrides.scopeRevision ?? 1
  const controller = createUiTranslationController({
    api,
    getFilters: () => filters,
    getScopeRevision: () => scopeRevision,
    publishReview: (payload) => {
      published.push(payload)
      return payload.scopeRevision === scopeRevision
    },
    leaveReview: () => published.push({ left: true }),
    refreshCatalog: () => published.push({ refreshed: true }),
    onEvent: (event) => events.push(event),
    schedule: scheduler.schedule,
    cancel: scheduler.cancel,
    ...overrides.controller,
  })
  return {
    controller,
    api,
    events,
    published,
    scheduler,
    setFilters: (next) => {
      filters = next
    },
    setScope: (next) => {
      scopeRevision = next
    },
  }
}

describe('createUiTranslationController — eligibility and one deliberate start', () => {
  it('reads candidates and the open-suggestion count for the current scope', async () => {
    const { controller, api, events } = buildUiController()

    const state = await controller.load()

    assert.equal(state.eligibility.state, 'eligible')
    assert.equal(state.eligibility.eligibleTotal, 3)
    assert.equal(state.suggestionTotal, 1)
    assert.equal(state.counterState, 'ready')
    assert.equal(events.at(-1).counterState, 'ready')
    const candidates = api.calls.find((c) => c.path === UI_CANDIDATES_PATH)
    assert.equal(candidates.config.params.target_language, 'de')
    assert.equal(candidates.config.params.limit, 100)
    assert.equal(events.at(-1).type, 'eligibility')
  })

  it('sends the configured limit to ui/candidates and max_items on start', async () => {
    const api = createFakeApi({
      respond: (entry) => {
        if (entry.path === UI_CANDIDATES_PATH) {
          return { data: { items: [], eligible_total: 250, missing_total: 250, has_more: false } }
        }
        if (entry.path === UI_SUGGESTIONS_PATH) return { data: { items: [], total: 0 } }
        if (entry.path === TASKS_PATH) return { data: { id: 'task-1' } }
        return { data: null }
      },
    })
    const { controller } = buildUiController({
      api,
      controller: { getLimit: () => 200 },
    })

    const state = await controller.load()
    assert.equal(state.eligibility.overCap, true)
    const candidates = api.calls.find((c) => c.path === UI_CANDIDATES_PATH)
    assert.equal(candidates.config.params.limit, 200)
    const suggestions = api.calls.find((c) => c.path === UI_SUGGESTIONS_PATH)
    assert.equal('limit' in suggestions.config.params, false)

    await controller.start()
    const startCalls = api.calls.filter((c) => c.path === TASKS_PATH)
    assert.equal(startCalls[0].body.plugin_parameters.max_items, 200)

    await controller.start({ maxItems: 500 })
    const startAfter = api.calls.filter((c) => c.path === TASKS_PATH)
    assert.equal(startAfter[1].body.plugin_parameters.max_items, 500)
  })

  it('never conflates a failed counter read with a known zero', async () => {
    const api = createFakeApi({
      respond: (entry) => {
        if (entry.path === UI_CANDIDATES_PATH) return { data: { items: [], eligible_total: 0, missing_total: 0, has_more: false } }
        if (entry.path === UI_SUGGESTIONS_PATH) return Promise.reject({ response: { status: 500 } })
        return { data: null }
      },
    })
    const { controller, events } = buildUiController({ api })

    const state = await controller.load()
    assert.equal(state.suggestionTotal, 0)
    assert.equal(state.counterState, 'error')
    assert.equal(events.at(-1).counterState, 'error')
    assert.equal(controller.getCounterState(), 'error')
  })

  it('starts exactly one run for the current language/filter and never auto-continues', async () => {
    const { controller, api, events } = buildUiController()

    const result = await controller.start()

    assert.equal(result.ok, true)
    const startCalls = api.calls.filter((c) => c.path === TASKS_PATH)
    assert.equal(startCalls.length, 1)
    assert.deepEqual(startCalls[0].body, {
      tasktype: UI_TASK_TYPE,
      plugin_parameters: {
        target_language: 'de',
        namespace: null,
        namespace_is_null: false,
        q: null,
        max_items: 100,
      },
      current_step: null,
    })
    // A terminal run must not silently start the next block.
    const run = { outcome: 'finished', generated: 3, attempted: 3 }
    events.push({ type: 'run', run })
    assert.equal(api.calls.filter((c) => c.path === TASKS_PATH).length, 1)
  })

  it('refuses a second start while one is in flight', async () => {
    const gate = deferred()
    const api = createFakeApi({ respond: (entry) => (entry.path === TASKS_PATH ? gate.promise : { data: null }) })
    const { controller } = buildUiController({ api })

    const first = controller.start()
    const second = await controller.start()
    assert.equal(second.ok, false)
    assert.equal(second.reason, 'pending')

    gate.resolve({ data: { id: 'task-1' } })
    await first
  })

  it('waits for the worker-created ui run of the started task', async () => {
    let runs = 0
    const api = createFakeApi({
      respond: (entry) => {
        if (entry.path === TASKS_PATH) return { data: { id: 'task-ui-1' } }
        if (entry.path === 'plugins/ai-translation/ui/runs') {
          runs += 1
          if (runs === 1) return Promise.reject({ response: { status: 404 } })
          return { data: { task_id: 'task-ui-1', outcome: 'running', attempted: 0, total: 4 } }
        }
        return { data: null }
      },
    })
    const { controller, events, scheduler } = buildUiController({ api })

    await controller.start()
    await flush()
    assert.equal(scheduler.jobs.length, 1)
    assert.equal(events.some((event) => event.type === 'run' && event.run !== null), false)

    await scheduler.runNext()
    const runEvent = events.find((event) => event.type === 'run' && event.run !== null)
    assert.equal(runEvent.run.task_id, 'task-ui-1')
    assert.equal(scheduler.jobs.length, 1)
  })

  it('exposes resume delegated to its run controller', async () => {
    // A start without a task id keeps today's grace-then-park semantics, so the
    // resume delegation stays observable (with keep-polling set, resume would
    // be a no-op by design).
    const api = createFakeApi({
      respond: (entry) => {
        if (entry.path === TASKS_PATH) return { data: {} }
        if (entry.path === 'plugins/ai-translation/ui/runs') {
          return Promise.reject({ response: { status: 404 } })
        }
        return { data: null }
      },
    })
    const { controller, scheduler } = buildUiController({ api })
    const runCalls = () => api.calls.filter((call) => call.path === 'plugins/ai-translation/ui/runs').length

    await controller.start()
    await flush()
    for (let poll = 0; poll < 5; poll += 1) {
      await scheduler.runNext()
    }
    assert.equal(scheduler.jobs.length, 0)

    const before = runCalls()
    await controller.resume()
    assert.equal(runCalls(), before + 1)
    assert.equal(scheduler.jobs.length, 0)
  })
})

describe('createUiTranslationController — editor language changes', () => {
  it('retires the old poller on a language switch and starts the new language clean', async () => {
    const gate = deferred()
    let runCalls = 0
    const api = createFakeApi({
      respond: (entry) => {
        if (entry.path === TASKS_PATH) return { data: { id: 'task-de' } }
        if (entry.path === 'plugins/ai-translation/ui/runs') {
          runCalls += 1
          if (runCalls === 1) return { data: { task_id: 'task-de', outcome: 'running', attempted: 1, total: 4 } }
          return gate.promise
        }
        return { data: null }
      },
    })
    const { controller, events, scheduler, setFilters } = buildUiController({ api })

    await controller.start()
    await flush()
    assert.equal(scheduler.jobs.length, 1)

    // One answer is still in flight when the language changes.
    const pendingPoll = scheduler.runNext()
    const runCallsBeforeSwitch = api.calls.filter((call) => call.path === 'plugins/ai-translation/ui/runs').length
    controller.setLanguage('fr')
    const switchIndex = events.length
    assert.deepEqual(events.at(-1), { type: 'run', run: null })

    gate.resolve({ data: { task_id: 'task-de', outcome: 'finished', generated: 2 } })
    await pendingPoll

    // The old job is cancelled, the in-flight answer discarded, exactly one
    // null run emitted and no event after the switch carries the old task id.
    assert.equal(scheduler.jobs.length, 0)
    assert.equal(events.slice(switchIndex - 1).filter((event) => event.type === 'run' && event.run === null).length, 1)
    assert.equal(events.slice(switchIndex).some((event) => event.run?.task_id === 'task-de'), false)

    // The next start belongs to the new language only.
    setFilters({ language: 'fr', namespace: undefined, namespaceIsNull: false, search: '' })
    await controller.start()
    const startCalls = api.calls.filter((call) => call.path === TASKS_PATH)
    assert.equal(startCalls.length, 2)
    assert.equal(startCalls[1].body.plugin_parameters.target_language, 'fr')
    const runLanguages = api.calls
      .filter((call) => call.path === 'plugins/ai-translation/ui/runs')
      .map((call) => call.config.params.target_language)
    assert.deepEqual(runLanguages.slice(0, runCallsBeforeSwitch), Array(runCallsBeforeSwitch).fill('de'))
    assert.deepEqual(runLanguages.slice(runCallsBeforeSwitch), ['fr'])
  })

  it('ignores an in-flight start whose language changed before the POST resolved', async () => {
    const gate = deferred()
    let taskCalls = 0
    const api = createFakeApi({
      respond: (entry) => {
        if (entry.path === TASKS_PATH) {
          taskCalls += 1
          if (taskCalls === 1) return gate.promise
          return { data: { id: 'task-fr' } }
        }
        if (entry.path === 'plugins/ai-translation/ui/runs') {
          return { data: { task_id: 'task-fr', outcome: 'running', attempted: 0, total: 3 } }
        }
        return { data: null }
      },
    })
    const { controller, events, setFilters } = buildUiController({ api })

    const pendingStart = controller.start()
    // The editor language moves while the de POST is still unresolved.
    controller.setLanguage('fr')
    setFilters({ language: 'fr', namespace: undefined, namespaceIsNull: false, search: '' })
    gate.resolve({ data: { id: 'task-de' } })

    const result = await pendingStart
    assert.equal(result.ok, false)
    assert.equal(result.reason, 'superseded')
    assert.equal(result.task.id, 'task-de')
    assert.deepEqual(result.scope, { language: 'de' })
    assert.equal(isStartSuperseded(result.scope, { language: 'fr' }), true)
    assert.equal(isStartSuperseded(result.scope, { language: 'de' }), false)

    // No controller for the left language was ever built and no de row emitted.
    assert.equal(
      api.calls.some(
        (call) => call.path === 'plugins/ai-translation/ui/runs' && call.config.params.target_language === 'de',
      ),
      false,
    )
    assert.equal(events.some((event) => event.run?.task_id === 'task-de'), false)

    // The next start posts the new language and polls it.
    await controller.start()
    const startCalls = api.calls.filter((call) => call.path === TASKS_PATH)
    assert.equal(startCalls[1].body.plugin_parameters.target_language, 'fr')
    assert.equal(
      api.calls.some(
        (call) => call.path === 'plugins/ai-translation/ui/runs' && call.config.params.target_language === 'fr',
      ),
      true,
    )
  })
})

describe('createUiTranslationController — mount-time run acquisition', () => {
  it('reads the existing run for the live language on mount and shows it without a start', async () => {
    let runs = 0
    const api = createFakeApi({
      respond: (entry) => {
        if (entry.path === UI_RUNS_PATH) {
          runs += 1
          if (runs === 1) {
            return { data: { task_id: 'task-existing-1', kind: 'ui', target_language: 'de', outcome: 'running', attempted: 1, generated: 0 } }
          }
          return { data: { task_id: 'task-existing-1', kind: 'ui', target_language: 'de', outcome: 'finished', attempted: 3, generated: 2 } }
        }
        if (entry.path === TASKS_PATH) return { data: { id: 'task-unexpected' } }
        return { data: null }
      },
    })
    const { controller, events, scheduler } = buildUiController({ api })

    const shown = await controller.loadRun('de')

    assert.equal(shown.task_id, 'task-existing-1')
    const runCalls = api.calls.filter((call) => call.path === UI_RUNS_PATH)
    assert.equal(runCalls.length, 1)
    assert.equal(runCalls[0].config.params.target_language, 'de')
    const runEvents = events.filter((event) => event.type === 'run' && event.run !== null)
    assert.equal(runEvents.length, 1)
    assert.equal(runEvents[0].run.task_id, 'task-existing-1')
    assert.equal(scheduler.jobs.length, 1)
    assert.equal(scheduler.jobs[0].ms, RUN_POLL_MS)
    assert.equal(api.calls.filter((call) => call.path === TASKS_PATH).length, 0)

    await scheduler.runNext()
    assert.equal(events.at(-1).run.outcome, 'finished')
    assert.equal(scheduler.jobs.length, 0)
  })

  it('never starts a task and never publishes a review on a mount acquisition', async () => {
    const api = createFakeApi({
      respond: (entry) => {
        if (entry.path === UI_RUNS_PATH) {
          return { data: { task_id: 'task-existing-2', kind: 'ui', target_language: 'de', outcome: 'finished', attempted: 3, generated: 3, skipped: 0, failed: 0 } }
        }
        if (entry.path === TASKS_PATH) return { data: { id: 'task-unexpected' } }
        return { data: null }
      },
    })
    const { controller, events, published } = buildUiController({ api })

    const acquired = await controller.loadRun('de')

    assert.equal(acquired.generated, 3)
    assert.equal(api.calls.filter((call) => call.path === TASKS_PATH).length, 0)
    assert.equal(api.calls.filter((call) => call.path === UI_SUGGESTIONS_PATH).length, 0)
    assert.equal(published.length, 0)
    assert.equal(events.some((event) => event.type === 'review'), false)
  })

  it('leaves a run poller that already exists for the language alone', async () => {
    const api = createFakeApi({
      respond: (entry) => {
        if (entry.path === TASKS_PATH) return { data: { id: 'task-live-1' } }
        if (entry.path === UI_RUNS_PATH) {
          return { data: { task_id: 'task-live-1', kind: 'ui', target_language: 'de', outcome: 'running', attempted: 1 } }
        }
        return { data: null }
      },
    })
    const { controller, scheduler } = buildUiController({ api })

    await controller.start()
    await flush()
    const runCalls = () => api.calls.filter((call) => call.path === UI_RUNS_PATH).length
    const before = runCalls()
    const jobsBefore = scheduler.jobs.length

    const result = await controller.loadRun('de')

    assert.equal(result.task_id, 'task-live-1')
    assert.equal(runCalls(), before)
    assert.equal(scheduler.jobs.length, jobsBefore)
  })

  it('builds nothing for a language the live filters no longer point at', async () => {
    const { controller, api } = buildUiController()

    assert.equal(await controller.loadRun('fr'), null)
    assert.equal(await controller.loadRun(''), null)
    assert.equal(api.calls.length, 0)
  })

  it('re-acquires the new language after setLanguage retired the old poller', async () => {
    let runs = 0
    const api = createFakeApi({
      respond: (entry) => {
        if (entry.path === UI_RUNS_PATH) {
          runs += 1
          if (runs === 1) {
            return { data: { task_id: 'task-de', kind: 'ui', target_language: 'de', outcome: 'running', attempted: 1 } }
          }
          return { data: { task_id: 'task-fr', kind: 'ui', target_language: 'fr', outcome: 'running', attempted: 0 } }
        }
        return { data: null }
      },
    })
    const { controller, events, scheduler, setFilters } = buildUiController({ api })

    await controller.loadRun('de')
    setFilters({ language: 'fr', namespace: undefined, namespaceIsNull: false, search: '' })
    controller.setLanguage('fr')
    const switchIndex = events.length

    const acquired = await controller.loadRun('fr')

    assert.equal(acquired.task_id, 'task-fr')
    const runCalls = api.calls.filter((call) => call.path === UI_RUNS_PATH)
    assert.equal(runCalls.filter((call) => call.config.params.target_language === 'fr').length, 1)
    assert.equal(events.slice(switchIndex).some((event) => event.run?.task_id === 'task-de'), false)
    assert.equal(events.slice(switchIndex).some((event) => event.run?.task_id === 'task-fr'), true)
    // The retired language's poll handle was cancelled; only the new run polls.
    assert.ok(scheduler.cancelled.length >= 1)
  })

  it('re-checks an idle mount acquisition once on resume', async () => {
    const api = createFakeApi({ respond: () => Promise.reject({ response: { status: 404 } }) })
    const { controller, scheduler } = buildUiController({ api })
    const runCalls = () => api.calls.filter((call) => call.path === UI_RUNS_PATH).length

    assert.equal(await controller.loadRun('de'), null)
    assert.equal(runCalls(), 1)
    assert.equal(scheduler.jobs.length, 0)

    await controller.resume()
    assert.equal(runCalls(), 2)
    assert.equal(scheduler.jobs.length, 0)
  })

  it('does not fire an armed auto-review from an acquired row', async () => {
    let runs = 0
    const api = createFakeApi({
      respond: (entry) => {
        if (entry.path === TASKS_PATH) return { data: { id: 'task-de-armed' } }
        if (entry.path === UI_RUNS_PATH) {
          runs += 1
          if (runs === 1) {
            return { data: { task_id: 'task-de-armed', kind: 'ui', target_language: 'de', outcome: 'failed', attempted: 1, generated: 0 } }
          }
          return { data: { task_id: 'task-fr-existing', kind: 'ui', target_language: 'fr', outcome: 'finished', attempted: 3, generated: 3, skipped: 0, failed: 0 } }
        }
        return { data: null }
      },
    })
    const { controller, events, published, setFilters } = buildUiController({ api })

    // A confirmed start whose awaited row is terminal failed leaves the
    // auto-review intent armed (generated stays 0).
    await controller.start()
    await flush()
    assert.equal(published.length, 0)
    assert.equal(events.some((event) => event.type === 'run' && event.run?.outcome === 'failed'), true)

    setFilters({ language: 'fr', namespace: undefined, namespaceIsNull: false, search: '' })
    controller.setLanguage('fr')
    const suggestionCalls = () => api.calls.filter((call) => call.path === UI_SUGGESTIONS_PATH).length
    const candidateCalls = () => api.calls.filter((call) => call.path === UI_CANDIDATES_PATH).length
    const suggestionsBefore = suggestionCalls()
    const candidatesBefore = candidateCalls()
    const eventsBefore = events.length

    const acquired = await controller.loadRun('fr')

    assert.equal(acquired.task_id, 'task-fr-existing')
    // The armed intent was cleared: neither the non-modal automatic table
    // review nor the modal-capable count refresh ran for the acquired row.
    assert.equal(published.length, 0)
    assert.equal(suggestionCalls(), suggestionsBefore)
    assert.equal(candidateCalls(), candidatesBefore)
    assert.equal(events.slice(eventsBefore).some((event) => event.type === 'review'), false)
  })
})

describe('createUiTranslationController — explicit existing-table review/apply', () => {
  it('publishes the current <=100 namespace/key rows and draft references', async () => {
    const { controller, published } = buildUiController()

    const review = await controller.enterReview()

    assert.equal(review.ok, true)
    assert.equal(review.count, 1)
    const payload = published.at(-1)
    assert.equal(payload.rows[0].uiStringId, UI_SUGGESTION.suggestion_id)
    assert.equal(payload.rows[0].key, 'nav.settings')
    assert.equal(payload.rows[0].codeDefault, 'Settings')
    assert.equal(payload.drafts[0].value, 'Einstellungen')
    assert.equal(payload.drafts[0].reference, UI_SUGGESTION.suggestion_id)
    assert.equal(payload.total, 1)
  })

  it('keeps edits local until an explicit apply sends exactly the displayed drafts', async () => {
    const { controller, api } = buildUiController()
    await controller.enterReview()

    controller.setDraftValue(UI_SUGGESTION.suggestion_id, 'Einstellungen (bearbeitet)')
    // No autosave: editing alone sends no request.
    assert.equal(api.calls.some((c) => c.path === UI_APPLY_PATH), false)

    const result = await controller.apply()
    assert.equal(result.status, 'confirmed')
    const call = api.calls.find((c) => c.path === UI_APPLY_PATH)
    assert.deepEqual(call.body.items, [
      { suggestion_id: UI_SUGGESTION.suggestion_id, value: 'Einstellungen (bearbeitet)' },
    ])
    assert.equal(call.body.target_language, 'de')
    assert.equal(call.config.skipRateLimitRetry, true)
  })

  it('blocks another apply after an unknown transport outcome until reconciled', async () => {
    const api = createFakeApi({
      respond: (entry) => {
        if (entry.path === UI_SUGGESTIONS_PATH) return { data: { items: [UI_SUGGESTION], total: 1 } }
        if (entry.path === UI_APPLY_PATH) {
          return Promise.reject({ response: { status: 503, data: { detail: { code: 'outcome_unknown' } } } })
        }
        return { data: null }
      },
    })
    const { controller } = buildUiController({ api })
    await controller.enterReview()

    const first = await controller.apply()
    assert.equal(first.status, 'unknown')
    assert.equal(controller.blocked(), true)

    const second = await controller.apply()
    assert.equal(second.status, 'blocked')
    assert.equal(api.calls.filter((c) => c.path === UI_APPLY_PATH).length, 1)

    await controller.reconcile()
    assert.equal(controller.blocked(), false)
  })

  it('discards one row only on a confirmed success and retains it otherwise', async () => {
    const okApi = createFakeApi({
      respond: (entry) => {
        if (entry.path === UI_SUGGESTIONS_PATH) return { data: { items: [UI_SUGGESTION], total: 1 } }
        if (entry.method === 'delete') return { data: { discarded: true } }
        return { data: null }
      },
    })
    const ok = buildUiController({ api: okApi })
    await ok.controller.enterReview()
    assert.equal(await ok.controller.discard(UI_SUGGESTION.suggestion_id), true)
    assert.equal(ok.controller.getReview(), null)

    const badApi = createFakeApi({
      respond: (entry) => {
        if (entry.path === UI_SUGGESTIONS_PATH) return { data: { items: [UI_SUGGESTION], total: 1 } }
        if (entry.method === 'delete') return Promise.reject({ response: { status: 500 } })
        return { data: null }
      },
    })
    const bad = buildUiController({ api: badApi })
    await bad.controller.enterReview()
    assert.equal(await bad.controller.discard(UI_SUGGESTION.suggestion_id), false)
    assert.equal(bad.controller.getReview().rows.length, 1)
  })

  it('hands the host table its edit and discard back-channel with the projection', async () => {
    const api = createFakeApi({
      respond: (entry) => {
        if (entry.path === UI_SUGGESTIONS_PATH) return { data: { items: [UI_SUGGESTION], total: 1 } }
        if (entry.method === 'delete') return { data: { discarded: true } }
        return { data: null }
      },
    })
    const { controller, published } = buildUiController({ api })
    await controller.enterReview()
    const payload = published.at(-1)

    payload.onDraftChange(UI_SUGGESTION.suggestion_id, 'Aus der Tabelle')
    assert.equal(controller.getReview().drafts[0].value, 'Aus der Tabelle')

    assert.equal(await payload.onDiscard(UI_SUGGESTION.suggestion_id), true)
    assert.equal(api.calls.filter((c) => c.method === 'delete').length, 1)
    assert.equal(controller.getReview(), null)
  })

  it('marks rows the apply reported invalid when it republishes the block', async () => {
    const api = createFakeApi({
      respond: (entry) => {
        if (entry.path === UI_SUGGESTIONS_PATH) return { data: { items: [UI_SUGGESTION], total: 1 } }
        if (entry.path === UI_APPLY_PATH) {
          return {
            data: {
              written: 0,
              skipped: 0,
              invalid: 1,
              results: [{ suggestion_id: UI_SUGGESTION.suggestion_id, status: 'invalid', reason: 'placeholder_mismatch' }],
            },
          }
        }
        return { data: null }
      },
    })
    const { controller, published } = buildUiController({
      api,
      controller: { invalidReasonText: () => 'Nicht gespeichert' },
    })
    await controller.enterReview()
    assert.equal(published.at(-1).drafts[0].invalid, undefined)

    await controller.apply()
    await new Promise((resolve) => setImmediate(resolve))

    const republished = published.filter((entry) => Array.isArray(entry.drafts)).at(-1)
    assert.equal(republished.drafts[0].invalid, true)
    assert.equal(republished.drafts[0].reasonText, 'Nicht gespeichert')
  })

  it('clearReview returns to browse and drops local edits', async () => {
    const { controller, published } = buildUiController()
    await controller.enterReview()
    controller.setDraftValue(UI_SUGGESTION.suggestion_id, 'Lokal')

    controller.clearReview()
    assert.equal(controller.getReview(), null)

    await controller.enterReview()
    assert.equal(published.at(-1).drafts[0].value, 'Einstellungen')
  })

  it('resets the unknown-outcome apply block when clearReview leaves the review', async () => {
    const api = createFakeApi({
      respond: (entry) => {
        if (entry.path === UI_SUGGESTIONS_PATH) return { data: { items: [UI_SUGGESTION], total: 1 } }
        if (entry.path === UI_APPLY_PATH) {
          return Promise.reject({ response: { status: 503, data: { detail: { code: 'outcome_unknown' } } } })
        }
        return { data: null }
      },
    })
    const { controller } = buildUiController({ api })
    await controller.enterReview()

    await controller.apply()
    assert.equal(controller.blocked(), true)

    controller.clearReview()
    assert.equal(controller.blocked(), false)
  })

  it('returns the display keys of skipped rows before the review rows are settled', async () => {
    const api = createFakeApi({
      respond: (entry) => {
        if (entry.path === UI_SUGGESTIONS_PATH) return { data: { items: [UI_SUGGESTION], total: 1 } }
        if (entry.path === UI_APPLY_PATH) {
          return {
            data: {
              written: 0,
              skipped: 1,
              invalid: 0,
              results: [{ suggestion_id: UI_SUGGESTION.suggestion_id, status: 'skipped', reason: 'superseded' }],
            },
          }
        }
        return { data: null }
      },
    })
    const { controller, events } = buildUiController({ api })
    await controller.enterReview()

    const outcome = await controller.apply()
    assert.equal(outcome.status, 'confirmed')
    assert.deepEqual(outcome.skippedKeys, ['nav.settings'])
    assert.deepEqual(events.find((event) => event.type === 'applied').skippedKeys, ['nav.settings'])
  })

  it('leaves the language run poller running when the review is cleared', async () => {
    let runs = 0
    const api = createFakeApi({
      respond: (entry) => {
        if (entry.path === TASKS_PATH) return { data: { id: 'task-stays' } }
        if (entry.path === 'plugins/ai-translation/ui/runs') {
          runs += 1
          return { data: { task_id: 'task-stays', outcome: 'running', attempted: runs } }
        }
        return { data: null }
      },
    })
    const { controller, scheduler } = buildUiController({ api })
    await controller.start()
    await flush()
    const before = runs
    assert.ok(scheduler.jobs.length > 0)

    controller.clearReview()
    assert.ok(scheduler.jobs.length > 0)

    await scheduler.runNext()
    assert.equal(runs, before + 1)
  })

  it('clears the apply block when the scope changes before the next apply', async () => {
    let applyCalls = 0
    const api = createFakeApi({
      respond: (entry) => {
        if (entry.path === UI_SUGGESTIONS_PATH) return { data: { items: [UI_SUGGESTION], total: 1 } }
        if (entry.path === UI_APPLY_PATH) {
          applyCalls += 1
          if (applyCalls === 1) {
            return Promise.reject({ response: { status: 503, data: { detail: { code: 'outcome_unknown' } } } })
          }
          return {
            data: {
              written: 1,
              skipped: 0,
              invalid: 0,
              results: [{ suggestion_id: UI_SUGGESTION.suggestion_id, status: 'written' }],
            },
          }
        }
        return { data: null }
      },
    })
    const { controller, setFilters, setScope } = buildUiController({ api })
    await controller.enterReview()
    await controller.apply()
    assert.equal(controller.blocked(), true)

    setFilters({ language: 'fr', namespace: undefined, namespaceIsNull: false, search: '' })
    setScope(2)
    controller.clearReview()
    assert.equal(controller.blocked(), false)

    await controller.enterReview()
    const outcome = await controller.apply()
    assert.equal(outcome.status, 'confirmed')
    assert.equal(applyCalls, 2)
  })

  it('never displays a review published for a scope that has already changed', async () => {
    const gate = deferred()
    const api = createFakeApi({
      respond: (entry) => (entry.path === UI_SUGGESTIONS_PATH ? gate.promise : { data: null }),
    })
    const { controller, published, setScope } = buildUiController({ api })

    const pending = controller.enterReview()
    setScope(2)
    gate.resolve({ data: { items: [UI_SUGGESTION], total: 1 } })

    const review = await pending
    assert.equal(review.ok, false)
    assert.equal(review.reason, 'stale')
    assert.equal(published.length, 0)
    assert.equal(controller.getReview(), null)
  })
})

describe('createUiTranslationController — modal capability and the close signal', () => {
  function modalRunApi() {
    let runs = 0
    return createFakeApi({
      respond: (entry) => {
        if (entry.path === TASKS_PATH) return { data: { id: 'task-modal' } }
        if (entry.path === 'plugins/ai-translation/ui/runs') {
          runs += 1
          if (runs === 1) {
            return { data: { task_id: 'task-modal', outcome: 'running', attempted: 1 } }
          }
          return {
            data: {
              task_id: 'task-modal',
              outcome: 'finished',
              attempted: 3,
              generated: 3,
              skipped: 0,
              failed: 0,
            },
          }
        }
        if (entry.path === UI_SUGGESTIONS_PATH) return { data: { items: [UI_SUGGESTION], total: 1 } }
        if (entry.path === UI_CANDIDATES_PATH) {
          return { data: { items: [], eligible_total: 0, missing_total: 0, has_more: false } }
        }
        return { data: null }
      },
    })
  }

  it('refreshes the count and publishes nothing when a terminal run arrives on a modal-capable host', async () => {
    const api = modalRunApi()
    const { controller, events, published, scheduler } = buildUiController({
      api,
      controller: { canOpenReviewModal: () => true },
    })
    const suggestionCalls = () =>
      api.calls.filter((call) => call.path === UI_SUGGESTIONS_PATH).length
    const before = suggestionCalls()

    await controller.start()
    await flush()
    await scheduler.runNext()
    await flush()
    await flush()

    // The modal never opens by itself: no session is published, no review is
    // entered, and the only effect is the fresh counter read.
    assert.equal(published.length, 0)
    assert.equal(events.some((event) => event.type === 'review'), false)
    assert.equal(suggestionCalls(), before + 1)
  })

  it('still publishes the automatic table review without the modal capability', async () => {
    const { controller, events, published, scheduler } = buildUiController({ api: modalRunApi() })

    await controller.start()
    await flush()
    await scheduler.runNext()
    await flush()

    const reviewEvent = events.find((event) => event.type === 'review')
    assert.ok(reviewEvent)
    assert.equal(reviewEvent.automatic, true)
    assert.equal(reviewEvent.focus, false)
    assert.equal(published.length, 1)
    assert.equal(typeof published[0].onClosed, 'function')
  })

  it('publishes a callable onClosed that clears drafts, emits review_closed and refreshes the count', async () => {
    const { controller, api, events, published } = buildUiController({
      controller: { canOpenReviewModal: () => true },
    })
    await controller.enterReview()
    const payload = published.at(-1)
    assert.equal(typeof payload.onClosed, 'function')

    controller.setDraftValue(UI_SUGGESTION.suggestion_id, 'Lokal')
    const suggestionCalls = () =>
      api.calls.filter((call) => call.path === UI_SUGGESTIONS_PATH).length
    const before = suggestionCalls()

    payload.onClosed()
    await flush()

    assert.equal(controller.getReview(), null)
    assert.equal(events.some((event) => event.type === 'review_closed'), true)
    assert.equal(suggestionCalls(), before + 1)

    // A confirmed close drops the plugin's draft overrides too.
    await controller.enterReview()
    assert.equal(published.at(-1).drafts[0].value, 'Einstellungen')

    // A re-publish after an apply carries the same close signal.
    const applied = await controller.apply()
    assert.equal(applied.status, 'confirmed')
    await flush()
    const republished = published.filter((entry) => Array.isArray(entry.rows)).at(-1)
    assert.equal(typeof republished.onClosed, 'function')
  })
})
