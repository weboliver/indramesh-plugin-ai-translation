// The ai-translation schema settings tab.
//
// The plugin contributes one `schemaSettingsSections` entry with the tab
// presentation, so it mounts only while the tab is open. It owns exactly the
// schema surface: the intro, the open-suggestion overview, the honest run
// status block, the on-demand check with its limit and the one start button.
// It never navigates on start and never cancels a run.
import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Button,
  CheckboxField,
  LucideIcon,
  SelectInput,
  api,
  confirmDialog,
  injectPluginStyles,
  interpolateDefault,
  usePluginTranslation,
} from '@indramesh/plugin-api'

import RunStatus from './RunStatus.jsx'
import SchemaReview from './SchemaReview.jsx'
import schemaStyles from './schema.css?inline'
import {
  DEFAULT_RUN_LIMIT,
  ERROR_COPY,
  RUN_LIMIT_OPTIONS,
  SCHEMA_AVAILABILITY_PATH,
  SCHEMA_OPEN_COUNT_PATH,
  SCHEMA_TRANSLATION_TYPES,
  bindResumeOnVisible,
  buildStartConfirmCopy,
  createRunStatusController,
  createSchemaTranslationController,
  isStartSuperseded,
  isTerminalOutcome,
  loadSchemaCandidates,
  normalizeTranslationTypes,
  retryAllowed,
  runBlockState,
  runOutcomeView,
  schemaMissingDisplay,
  schemaStartBlock,
  summarizeSchemaCandidates,
} from './translation-state.js'

const PLUGIN_NAME = 'ai-translation'

function stylesWereRefused() {
  if (typeof document === 'undefined') return false
  const element = document.querySelector(
    'style[data-plugin-owner="ai-translation"][data-plugin-style="schema"]',
  )
  return !!element && element.sheet === null
}

export default function SchemaSection({ schema }) {
  const { t } = usePluginTranslation(PLUGIN_NAME)
  const schemaId = schema?.id ?? null
  const defaultLanguageCode = schema?.default_language_code ?? null

  const [available, setAvailable] = useState(null)
  const [openCount, setOpenCount] = useState(null)
  const [openCountState, setOpenCountState] = useState('loading') // loading | ready | error
  const [targetLanguages, setTargetLanguages] = useState([])
  const [run, setRun] = useState(null)
  const [status, setStatus] = useState('idle') // idle | starting | error | conflict
  const [errorCode, setErrorCode] = useState(null)
  const [stylesRefused, setStylesRefused] = useState(false)
  const [selectedKinds, setSelectedKinds] = useState(() => [...SCHEMA_TRANSLATION_TYPES])
  const [runLimit, setRunLimit] = useState(DEFAULT_RUN_LIMIT)
  const [candidates, setCandidates] = useState(null)
  const [candidateState, setCandidateState] = useState('idle') // idle | loading | ready | error
  const [candidateTruncated, setCandidateTruncated] = useState(false)
  const [candidateLimit, setCandidateLimit] = useState(DEFAULT_RUN_LIMIT)
  const [candidateStale, setCandidateStale] = useState(false)
  // A confirmed start renders the queued block from local state until the
  // started task's own run row arrives.
  const [pendingStart, setPendingStart] = useState(null) // { taskId, atMs } | null
  const [dismissedTaskId, setDismissedTaskId] = useState(null)
  // The review list now lives in a plugin-owned native <dialog>: this section
  // keeps the entry, the open flag and the trigger that gave it focus.
  const [reviewOpen, setReviewOpen] = useState(false)

  const mountedRef = useRef(true)
  const reviewTriggerRef = useRef(null)
  const checkButtonRef = useRef(null)
  const wasCheckingRef = useRef(false)
  const reviewWasOpenRef = useRef(false)
  const errorTitleRef = useRef(null)
  const candidateSeqRef = useRef(0)
  const awaitingRunRef = useRef(false)
  // The scope that is live in this render; a late start answer is compared with
  // it after the await (D-08/D-14 supersession).
  const liveScopeRef = useRef(null)
  // A run this mount saw non-terminal stays visible and hideable when it
  // reaches `finished`, also with zero open suggestions (D-07/D-09).
  const watchedTaskId = useRef(null)
  const lastRunTaskRef = useRef(null)
  const rootRef = useRef(null)

  // The host keeps one section instance across schema routes, so a different
  // schemaId means everything below describes a schema that is no longer on
  // screen. Drop it during render (React's "adjust state when a prop changes"
  // pattern): the new schema's first answer decides the block, never the
  // previous schema's run or a stale conflict/error notice.
  const [boundSchemaId, setBoundSchemaId] = useState(schemaId)
  if (boundSchemaId !== schemaId) {
    setBoundSchemaId(schemaId)
    setRun(null)
    setStatus('idle')
    setErrorCode(null)
    setSelectedKinds([...SCHEMA_TRANSLATION_TYPES])
    setRunLimit(DEFAULT_RUN_LIMIT)
    setCandidates(null)
    setCandidateTruncated(false)
    setCandidateLimit(DEFAULT_RUN_LIMIT)
    setCandidateStale(false)
    setCandidateState('idle')
    setOpenCount(null)
    setOpenCountState('loading')
    setPendingStart(null)
    setDismissedTaskId(null)
    // Edits belong to the schema that is no longer on screen: close without a
    // dirty guard.
    setReviewOpen(false)
    watchedTaskId.current = null
    lastRunTaskRef.current = null
    awaitingRunRef.current = false
    candidateSeqRef.current += 1
  }
  liveScopeRef.current = { schemaId }

  // Both controllers freeze their schemaId at construction, so they must be
  // rebuilt for the schema that is on screen. The mount effect below stops the
  // previous controller when the memo yields a new one.
  const runController = useMemo(
    () =>
      schemaId
        ? createRunStatusController({
            api,
            kind: 'schema',
            schemaId,
            onEvent: (event) => {
              if (!mountedRef.current) return
              if (event.type === 'run') setRun(event.run)
              else if (event.type === 'run_error') {
                setRun(null)
                setPendingStart(null)
              }
            },
          })
        : null,
    [schemaId],
  )

  const startController = useMemo(
    () => (schemaId ? createSchemaTranslationController({ api, schemaId }) : null),
    [schemaId],
  )

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
    }
  }, [])

  // A run this section saw non-terminal (or that it started) reaches a
  // terminal outcome: an existing check result becomes stale, it is not
  // re-checked automatically.
  useEffect(() => {
    if (!run) return
    if (!isTerminalOutcome(run.outcome)) {
      awaitingRunRef.current = true
      return
    }
    if (awaitingRunRef.current) {
      awaitingRunRef.current = false
      setCandidateStale(true)
    }
  }, [run])

  // Focus returns to the check button after the check finishes when the
  // browser dropped it on <body> while the button was disabled.
  useEffect(() => {
    if (candidateState === 'loading') {
      wasCheckingRef.current = true
      return
    }
    if (!wasCheckingRef.current) return
    wasCheckingRef.current = false
    if (typeof document !== 'undefined' && document.activeElement === document.body) {
      checkButtonRef.current?.focus?.()
    }
  }, [candidateState])

  // Record that this mount watched a run work, so its eventual `finished`
  // result stays visible and hideable even with a clean zero count; a newer
  // task id starts a fresh dismissal state.
  useEffect(() => {
    if (!run) return
    if (lastRunTaskRef.current !== run.task_id) {
      lastRunTaskRef.current = run.task_id
      setDismissedTaskId(null)
      watchedTaskId.current = null
    }
    if (!isTerminalOutcome(run.outcome) && run.task_id !== null && run.task_id !== undefined) {
      watchedTaskId.current = run.task_id
    }
  }, [run])

  // The local queued block yields to the started task's own run row; any other
  // row is not the one this surface just started.
  useEffect(() => {
    if (
      pendingStart !== null && run !== null &&
      String(run.task_id) === String(pendingStart.taskId)
    ) {
      setPendingStart(null)
    }
  }, [run, pendingStart])

  // After hiding the block, focus moves to the review entry, else the enabled
  // Start button, else the section root (UI-SPEC §3). The review entry exists
  // once plan 04 lands; the lookup needs no change then.
  useEffect(() => {
    if (dismissedTaskId === null) return
    const root = rootRef.current
    if (!root) return
    const reviewEntry = root.querySelector('[data-testid="plugin-ai-translation-schema-review-open"]')
    const startButton = root.querySelector('[data-testid="plugin-ai-translation-schema-start"]:not([disabled])')
    const target = reviewEntry ?? startButton ?? root
    target?.focus?.()
  }, [dismissedTaskId])

  // Closing the review dialog returns focus to the entry that opened it; when
  // the count dropped to zero the entry is gone, so Start follows, then the
  // section root (UI-SPEC §5 Focus table).
  useEffect(() => {
    if (reviewOpen) {
      reviewWasOpenRef.current = true
      return
    }
    if (!reviewWasOpenRef.current) return
    reviewWasOpenRef.current = false
    const trigger = reviewTriggerRef.current
    if (trigger && trigger.isConnected) {
      trigger.focus()
      return
    }
    const startButton = rootRef.current?.querySelector(
      '[data-testid="plugin-ai-translation-schema-start"]:not([disabled])',
    )
    const target = startButton ?? rootRef.current
    target?.focus?.()
  }, [reviewOpen])

  useEffect(() => {
    const handle = injectPluginStyles(PLUGIN_NAME, 'schema', schemaStyles)
    if (!handle?.ok || stylesWereRefused()) setStylesRefused(true)
    return () => handle?.release?.()
  }, [])

  // Availability, enabled languages and the open-suggestion overview. All are
  // silent; a failure keeps generation hidden (fail closed).
  useEffect(() => {
    if (!schemaId) return undefined
    let cancelled = false

    api
      .get(SCHEMA_AVAILABILITY_PATH)
      .then((response) => {
        if (!cancelled) setAvailable(response?.data?.available === true)
      })
      .catch(() => {
        if (!cancelled) setAvailable(false)
      })

    api
      .get(`schemas/${schemaId}/languages`)
      .then((response) => {
        if (cancelled) return
        const languages = Array.isArray(response?.data) ? response.data : []
        setTargetLanguages(languages.filter((language) => language.code !== defaultLanguageCode))
      })
      .catch(() => {
        if (!cancelled) setTargetLanguages([])
      })

    api
      .get(SCHEMA_OPEN_COUNT_PATH, { params: { schema_id: schemaId } })
      .then((response) => {
        if (cancelled) return
        setOpenCount(response?.data?.open_count ?? 0)
        setOpenCountState('ready')
      })
      .catch(() => {
        if (cancelled) return
        setOpenCount(null)
        setOpenCountState('error')
      })

    return () => {
      cancelled = true
    }
  }, [schemaId, defaultLanguageCode])

  // Find the active/latest run on mount and keep polling until terminal; the
  // controller stops on unmount and never cancels a background task.
  useEffect(() => {
    if (!schemaId || !runController) return undefined
    void runController.start()
    return () => runController.stop()
  }, [runController, schemaId])

  // An idle poller (a schema without a run) looks again when the tab becomes
  // visible or the window regains focus — one re-check, never a background poll.
  useEffect(() => {
    if (!schemaId || !runController) return undefined
    return bindResumeOnVisible(runController, { doc: document, win: window })
  }, [runController, schemaId])

  useEffect(() => {
    if (status === 'error') errorTitleRef.current?.focus()
  }, [status])

  // The local queued block wins over any run row that is not the started task,
  // so a previous terminal run can never stay on screen after a confirmed start
  // (the run controller drops it too; this is the render-side guard).
  const pendingRun = pendingStart
    ? {
        outcome: 'running',
        task_id: pendingStart.taskId,
        started_at: new Date(pendingStart.atMs).toISOString(),
        attempted: 0,
        generated: 0,
        skipped: 0,
        failed: 0,
      }
    : null
  const displayRun =
    pendingStart !== null && (run === null || String(run?.task_id) !== String(pendingStart.taskId))
      ? pendingRun
      : run
  const displayView = displayRun ? runOutcomeView(displayRun) : null
  const block = displayRun
    ? runBlockState(displayView, {
        counterState: openCountState,
        openCount,
        dismissedTaskId,
        watched: watchedTaskId.current === displayRun.task_id,
      })
    : null
  const running = displayRun !== null && !isTerminalOutcome(displayRun.outcome)
  const noTargetLanguages = targetLanguages.length === 0
  const busy = status === 'starting'
  const checking = candidateState === 'loading'
  const errorCopy = errorCode ? ERROR_COPY[errorCode] : null
  const showStart = available === true && !running
  const summary = useMemo(
    () => summarizeSchemaCandidates(candidates, selectedKinds, candidateTruncated),
    [candidates, selectedKinds, candidateTruncated],
  )
  const missingDisplay = candidateState === 'ready' ? schemaMissingDisplay(summary) : null
  const summaryIsStale = candidateState === 'ready' && candidateStale
  const hasResult = candidateState === 'ready'
  const startBlock = schemaStartBlock({
    selected: selectedKinds,
    summary: summaryIsStale ? null : summary,
  })

  const refreshOpenCount = () => {
    api
      .get(SCHEMA_OPEN_COUNT_PATH, { params: { schema_id: schemaId } })
      .then((response) => {
        if (!mountedRef.current) return
        setOpenCount(response?.data?.open_count ?? 0)
        setOpenCountState('ready')
      })
      .catch(() => {
        if (!mountedRef.current) return
        setOpenCount(null)
        setOpenCountState('error')
      })
  }

  const refreshAfterReview = () => {
    refreshOpenCount()
    setCandidateStale(true)
  }

  const toggleKind = (kind) => {
    setSelectedKinds((current) => {
      const next = current.includes(kind)
        ? current.filter((entry) => entry !== kind)
        : [...current, kind]
      return normalizeTranslationTypes(next)
    })
    setCandidateStale(true)
  }

  const handleLimitChange = (event) => {
    const next = Number(event.target.value)
    if (!RUN_LIMIT_OPTIONS.includes(next)) return
    setRunLimit(next)
    setCandidateStale(true)
  }

  const handleCheck = async () => {
    if (checking || busy || !schemaId) return
    if (normalizeTranslationTypes(selectedKinds).length === 0) return
    const seq = candidateSeqRef.current + 1
    candidateSeqRef.current = seq
    const requestedSchemaId = schemaId
    const requestedLimit = runLimit
    setCandidateState('loading')
    const result = await loadSchemaCandidates({
      api,
      schemaId: requestedSchemaId,
      limit: requestedLimit,
      translationTypes: selectedKinds,
    })
    if (!mountedRef.current || seq !== candidateSeqRef.current) return
    if (liveScopeRef.current?.schemaId !== requestedSchemaId) return
    if (!result.ok) {
      setCandidates(null)
      setCandidateTruncated(false)
      setCandidateLimit(requestedLimit)
      setCandidateStale(false)
      setCandidateState('error')
      return
    }
    setCandidates(result.items)
    setCandidateTruncated(result.truncated)
    setCandidateLimit(result.limit)
    setCandidateStale(false)
    setCandidateState('ready')
  }

  const handleDismiss = () => {
    if (!displayRun) return
    setDismissedTaskId(displayRun.task_id ?? null)
  }

  const handleStart = async () => {
    if (busy) return
    // Every start (the Start button and the Try again button share this
    // handler) is confirmed first. Cancel/Escape/backdrop is a true no-op.
    const confirmCopy = buildStartConfirmCopy({ surface: 'schema', limit: runLimit, t })
    const confirmed = await confirmDialog({
      title: confirmCopy.title,
      message: confirmCopy.message,
      confirmLabel: confirmCopy.confirmLabel,
    })
    if (!confirmed) return
    if (!mountedRef.current) return
    setStatus('starting')
    setErrorCode(null)
    const result =
      (await startController?.start({
        translationTypes: selectedKinds,
        maxItems: runLimit,
      })) ?? {
        ok: false,
        reason: 'ignored',
      }
    if (!mountedRef.current) return
    // A start that resolves after the schema changed belongs to the schema the
    // user left: ignore it (the POST is not cancelled; no new backend call).
    if (isStartSuperseded(result.scope, liveScopeRef.current)) return
    if (result.ok) {
      setStatus('idle')
      awaitingRunRef.current = true
      setPendingStart({ taskId: result.task?.id ?? null, atMs: Date.now() })
      runController?.stop()
      void runController?.start({ awaitRun: true, taskId: result.task?.id ?? null })
      refreshOpenCount()
      setCandidateStale(true)
      return
    }
    if (result.reason === 'pending' || result.reason === 'ignored' || result.reason === 'invalid') {
      setStatus('idle')
      return
    }
    if (result.code === 'already_running') {
      setStatus('conflict')
      runController?.stop()
      void runController?.start()
      return
    }
    setStatus('error')
    setErrorCode(result.code ?? 'unexpected')
  }

  if (stylesRefused) {
    return (
      <div className="aitr-schema" data-testid="plugin-ai-translation-schema">
        <div className="aitr-styles-refused" role="alert" data-testid="plugin-ai-translation-schema-styles-refused">
          {t(
            'styles.refused.section',
            'The AI translation section could not be styled, so it is not shown. Manual translation still works.',
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="aitr-schema" data-testid="plugin-ai-translation-schema" ref={rootRef} tabIndex={-1}>
      <p className="aitr-intro">
        {t(
          'schema.intro',
          'Suggests missing translations for the kinds you select below (ObjectTypes, attributes, select options, object values, statuses and reference types) in every enabled target language. You review every suggestion before it is saved; nothing is saved automatically.',
        )}
      </p>

      {available === false && (
        <div
          className="aitr-notice"
          role="status"
          data-testid="plugin-ai-translation-schema-unavailable"
        >
          <LucideIcon name="info" aria-hidden="true" />
          <span>
            {t(
              'error.not_configured.body',
              'AI translation is not set up correctly. Ask an administrator to check the AI configuration. Manual translation still works.',
            )}
          </span>
        </div>
      )}

      {openCountState === 'ready' && openCount !== null && openCount > 0 && (
        <div className="aitr-review-entry">
          <p className="aitr-open-count" data-testid="plugin-ai-translation-open-count">
            {openCount === 1
              ? t('schema.open_count.one', '{{count}} suggestion is waiting for review in this schema.', {
                  count: openCount,
                })
              : t('schema.open_count.other', '{{count}} suggestions are waiting for review in this schema.', {
                  count: openCount,
                })}
          </p>
          <Button
            ref={reviewTriggerRef}
            type="button"
            variant="outline"
            size="sm"
            leftIcon="list-checks"
            aria-haspopup="dialog"
            data-testid="plugin-ai-translation-schema-review-open"
            onClick={() => setReviewOpen(true)}
          >
            {t('schema.review.open', 'Review suggestions')}
          </Button>
        </div>
      )}

      {displayRun && block?.visible && (
        <RunStatus
          run={displayRun}
          surface="schema"
          openCount={openCount}
          startedAtMs={pendingStart?.atMs ?? null}
          pendingTaskId={pendingStart?.taskId ?? null}
          hasRunRow={displayRun === run && run !== null}
          onDismiss={block.dismissible ? handleDismiss : null}
        />
      )}

      {displayRun === null && available === true && (
        <div className="aitr-empty" data-testid="plugin-ai-translation-empty">
          <p className="aitr-empty-title">{t('schema.empty.title', 'No AI translation run yet')}</p>
          <p className="aitr-empty-body">
            {t(
              'schema.empty.body',
              'Start a run to get suggestions for missing translations. You review and apply them before anything is saved.',
            )}
          </p>
        </div>
      )}

      <SchemaReview
        open={reviewOpen}
        onClose={() => setReviewOpen(false)}
        schemaId={schemaId}
        openCount={openCount}
        onChanged={refreshAfterReview}
      />

      {status === 'conflict' && (
        <div className="aitr-notice" role="status" data-testid="plugin-ai-translation-schema-conflict">
          <LucideIcon name="clock" aria-hidden="true" />
          <span>
            {t(
              'schema.conflict.body',
              'An AI translation is already running for this schema. Wait for it to finish, then start again.',
            )}
          </span>
        </div>
      )}

      {status === 'error' && errorCopy && (
        <div className="aitr-error" role="alert" data-testid="plugin-ai-translation-schema-error">
          <p ref={errorTitleRef} tabIndex={-1} className="aitr-error-title" data-testid="plugin-ai-translation-schema-error-title">
            <LucideIcon name="circle-alert" aria-hidden="true" />
            {t(errorCopy.titleKey, errorCopy.title)}
          </p>
          <p className="aitr-error-body">{t(errorCopy.bodyKey, errorCopy.body)}</p>
          {retryAllowed(errorCode) && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-auto min-h-8 whitespace-normal font-semibold"
              data-testid="plugin-ai-translation-schema-retry"
              onClick={handleStart}
            >
              {t('error.try_again', 'Try again')}
            </Button>
          )}
        </div>
      )}

      {showStart && (
        <div className="aitr-actions">
          <fieldset
            className="aitr-kinds"
            data-testid="plugin-ai-translation-schema-kinds"
          >
            <legend className="aitr-kinds-legend">{t('schema.kinds.legend', 'Translate')}</legend>
            <div className="aitr-kinds-grid">
              {SCHEMA_TRANSLATION_TYPES.map((kind) => (
                <CheckboxField
                  key={kind}
                  id={`aitr-schema-kind-${kind}`}
                  data-testid={`plugin-ai-translation-schema-kind-${kind}`}
                  label={t(`schema.kinds.${kind}`, kind)}
                  checked={selectedKinds.includes(kind)}
                  onChange={() => toggleKind(kind)}
                  disabled={busy || checking}
                />
              ))}
            </div>
          </fieldset>

          {!noTargetLanguages && (
            <div className="aitr-limit-row">
              <label htmlFor="aitr-schema-limit" className="aitr-limit-label">
                {t('schema.limit.label', 'At most')}
              </label>
              <SelectInput
                id="aitr-schema-limit"
                data-testid="plugin-ai-translation-schema-limit"
                className="h-8 w-auto py-0"
                value={String(runLimit)}
                options={RUN_LIMIT_OPTIONS.map((value) => ({
                  value: String(value),
                  label: interpolateDefault(
                    t('schema.limit.option', '{{count}} items'),
                    { count: value },
                  ),
                }))}
                disabled={busy || checking}
                onChange={handleLimitChange}
              />
              <Button
                ref={checkButtonRef}
                type="button"
                variant="outline"
                size="sm"
                leftIcon="search-check"
                className="h-auto min-h-8 whitespace-normal font-semibold"
                data-testid="plugin-ai-translation-schema-check"
                loading={checking}
                disabled={busy || checking || selectedKinds.length === 0}
                onClick={handleCheck}
              >
                {hasResult
                  ? t('schema.check.again', 'Check again')
                  : t('schema.check.action', 'Check')}
              </Button>
            </div>
          )}

          {!noTargetLanguages && (
            <p
              className={`aitr-missing${summaryIsStale ? ' aitr-missing-stale' : ''}`}
              role="status"
              aria-live="polite"
              data-testid="plugin-ai-translation-schema-missing"
            >
              {candidateState === 'idle' &&
                t(
                  'schema.check.idle',
                  'Check how many translations are missing in this selection.',
                )}
              {candidateState === 'loading' &&
                t('schema.missing.loading', 'Counting missing translations…')}
              {candidateState === 'error' &&
                t(
                  'schema.check.failed',
                  'The check did not finish. Check again, or start a run anyway.',
                )}
              {candidateState === 'ready' &&
                missingDisplay &&
                (missingDisplay.key === 'schema.missing.at_least' ? (
                  interpolateDefault(
                    t(
                      'schema.missing.at_least',
                      'At least {{count}} missing translations in this selection. The check stopped at {{limit}} items that need a translation.',
                    ),
                    { count: missingDisplay.count, limit: candidateLimit },
                  )
                ) : missingDisplay.key === 'schema.missing.none' ? (
                  t('schema.missing.none', 'No missing translations in this selection.')
                ) : (
                  <>
                    {interpolateDefault(
                      missingDisplay.key === 'schema.missing.one'
                        ? t(
                            'schema.missing.one',
                            '{{count}} missing translation in this selection.',
                          )
                        : t(
                            'schema.missing.other',
                            '{{count}} missing translations in this selection.',
                          ),
                      { count: missingDisplay.count },
                    )}
                    {summary.requestable === 0
                      ? ` ${t(
                          'schema.missing.all_waiting',
                          'Every missing translation in this selection already has a suggestion waiting for review.',
                        )}`
                      : summary.waiting > 0
                        ? ` ${interpolateDefault(
                            summary.waiting === 1
                              ? t(
                                  'schema.missing.waiting.one',
                                  '{{count}} of them already has a suggestion waiting for review.',
                                )
                              : t(
                                  'schema.missing.waiting.other',
                                  '{{count}} of them already have a suggestion waiting for review.',
                                ),
                            { count: summary.waiting },
                          )}`
                        : null}
                  </>
                ))}
            </p>
          )}

          {!noTargetLanguages && summaryIsStale && (
            <p className="aitr-helper" data-testid="plugin-ai-translation-schema-stale">
              {t(
                'schema.check.stale',
                'This result is out of date. Check again to see the current number.',
              )}
            </p>
          )}

          {startBlock === 'none_selected' && (
            <p className="aitr-helper" data-testid="plugin-ai-translation-schema-none-selected">
              {t(
                'schema.kinds.none_selected',
                'Select at least one kind to check or start a run.',
              )}
            </p>
          )}

          <Button
            type="button"
            variant="outline"
            size="sm"
            leftIcon="sparkles"
            className="h-auto min-h-8 whitespace-normal font-semibold"
            data-testid="plugin-ai-translation-schema-start"
            disabled={busy || checking || noTargetLanguages || startBlock !== null}
            loading={busy}
            onClick={handleStart}
          >
            {t('schema.start', 'Translate schema with AI')}
          </Button>
          {!noTargetLanguages && (
            <p className="aitr-helper" data-testid="plugin-ai-translation-schema-run-limit">
              {interpolateDefault(
                t('schema.run_limit', 'One run translates at most {{limit}} items.'),
                { limit: runLimit },
              )}
            </p>
          )}
          {noTargetLanguages && (
            <p className="aitr-helper" data-testid="plugin-ai-translation-schema-prerequisite">
              {t(
                'schema.prerequisite',
                'Enable at least one target language for this schema to request translations.',
              )}
            </p>
          )}
        </div>
      )}
    </div>
  )
}
