// The ai-translation UI-language admin action.
//
// It renders in the existing translation admin action row, directly after the
// filter bar. Browse view shows the eligible count, the run limit and one
// deliberate start plus the "Review N suggestions" entry; review view publishes
// the neutral session to the host. On a Core 1.0.3 host (the additive
// `reviewModal` prop) the review zone renders inside the Core review modal
// through createPortal and the catalog table stays in browse mode; without the
// prop the table narrows exactly as before. It never navigates, never reveals a
// second step, never auto-continues to the next block and never replays an
// uncertain write. All copy is plugin-owned.
import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  Button,
  LucideIcon,
  SelectInput,
  api,
  confirmDialog,
  injectPluginStyles,
  interpolateDefault,
  usePluginTranslation,
} from '@indramesh/plugin-api'

import RunStatus from './RunStatus.jsx'
import styles from './admin.css?inline'
import {
  DEFAULT_RUN_LIMIT,
  ERROR_COPY,
  RUN_LIMIT_OPTIONS,
  bindResumeOnVisible,
  buildStartConfirmCopy,
  createUiTranslationController,
  isStartSuperseded,
  isTerminalOutcome,
  retryAllowed,
  runBlockState,
  runOutcomeView,
} from './translation-state.js'

const PLUGIN_NAME = 'ai-translation'

function stylesWereRefused() {
  if (typeof document === 'undefined') return false
  const element = document.querySelector(
    'style[data-plugin-owner="ai-translation"][data-plugin-style="admin"]',
  )
  return !!element && element.sheet === null
}

export default function AdminAction({
  filters,
  scopeRevision,
  canWrite,
  publishReview,
  leaveReview,
  refreshCatalog,
  reviewModal,
}) {
  const { t } = usePluginTranslation(PLUGIN_NAME)
  const language = filters?.language ?? 'en'
  // D-02/D-06: the additive host prop is the only capability signal. Core 1.0.2
  // and older pass nothing, so the table review stays exactly as it was.
  const modalCapable =
    typeof reviewModal?.open === 'function' && typeof reviewModal?.getContainer === 'function'

  const [eligibility, setEligibility] = useState(null)
  const [suggestionTotal, setSuggestionTotal] = useState(0)
  const [suggestionCounterState, setSuggestionCounterState] = useState('loading')
  const [run, setRun] = useState(null)
  const [review, setReview] = useState(null)
  const [status, setStatus] = useState('idle') // idle | starting | conflict | error
  const [errorCode, setErrorCode] = useState(null)
  const [applyBusy, setApplyBusy] = useState(false)
  const [applyOutcome, setApplyOutcome] = useState(null)
  const [applyBlocked, setApplyBlocked] = useState(false)
  const [stylesRefused, setStylesRefused] = useState(false)
  const [runLimit, setRunLimit] = useState(DEFAULT_RUN_LIMIT)
  // E7 loading: the Review button shows its own busy state until enterReview has
  // published the session, so the modal opens only with its rows.
  const [reviewBusy, setReviewBusy] = useState(false)
  // Set while the portal is mounted inside the Core modal; survives an empty
  // review (the apply result stays visible above the Core empty state).
  const [portalNode, setPortalNode] = useState(null)
  // Requests the review-heading focus once the heading has actually mounted;
  // a ref read right after setReview() would still be null.
  const [reviewFocusPending, setReviewFocusPending] = useState(false)
  const inReview = !!review && review.rows.length > 0
  // A confirmed start renders the queued block from local state until the
  // started task's own run row arrives.
  const [pendingStart, setPendingStart] = useState(null) // { taskId, atMs } | null
  const [dismissedTaskId, setDismissedTaskId] = useState(null)

  const mountedRef = useRef(true)
  const errorTitleRef = useRef(null)
  const resultRef = useRef(null)
  const reviewHeaderRef = useRef(null)
  const browseRootRef = useRef(null)
  // The language that is live in this render; a late start answer is compared
  // with it after the await (D-08/D-14 supersession).
  const liveScopeRef = useRef(null)
  // A run this mount saw non-terminal stays visible and hideable when it
  // reaches `finished`, also with zero open suggestions (D-07/D-09).
  const watchedTaskId = useRef(null)
  const lastRunTaskRef = useRef(null)
  const previousLanguageRef = useRef(language)
  liveScopeRef.current = { language }

  // Keep the latest scope values and host seams available to the controller's
  // lazy getters without recreating it on every render: a scope change hands
  // in a fresh host review session.
  const filtersRef = useRef(filters)
  const scopeRevisionRef = useRef(scopeRevision)
  const limitRef = useRef(runLimit)
  const hostRef = useRef(null)
  const tRef = useRef(t)
  const onEventRef = useRef(null)
  const reviewModalRef = useRef(reviewModal)
  const modalCapableRef = useRef(modalCapable)
  filtersRef.current = filters
  scopeRevisionRef.current = scopeRevision
  limitRef.current = runLimit
  hostRef.current = { publishReview, leaveReview, refreshCatalog }
  tRef.current = t
  reviewModalRef.current = reviewModal
  modalCapableRef.current = modalCapable

  const controllerRef = useRef(null)
  if (controllerRef.current === null) {
    controllerRef.current = createUiTranslationController({
      api,
      getFilters: () => filtersRef.current,
      getScopeRevision: () => scopeRevisionRef.current,
      getLimit: () => limitRef.current,
      publishReview: (payload) => hostRef.current.publishReview?.(payload) ?? false,
      leaveReview: () => hostRef.current.leaveReview?.(),
      refreshCatalog: () => hostRef.current.refreshCatalog?.(),
      canOpenReviewModal: () => modalCapableRef.current,
      invalidReasonText: () =>
        tRef.current('admin.row_invalid', 'This suggestion was not saved. Edit or discard it.'),
      onEvent: (event) => onEventRef.current?.(event),
    })
  }
  const controller = controllerRef.current

  onEventRef.current = (event) => {
    if (!mountedRef.current) return
    switch (event.type) {
      case 'eligibility':
        setEligibility(event.eligibility)
        setSuggestionTotal(event.suggestionTotal)
        setSuggestionCounterState(event.counterState ?? 'loading')
        break
      case 'run':
        setRun(event.run)
        break
      case 'run_error':
        setRun(null)
        setPendingStart(null)
        break
      case 'started':
        setStatus('idle')
        break
      case 'start_error':
        setStatus(event.code === 'already_running' ? 'conflict' : 'error')
        setErrorCode(event.code)
        break
      case 'review':
        setReview(controller.getReview())
        setApplyOutcome(null)
        if (event.focus) setReviewFocusPending(true)
        break
      case 'review_empty':
        // The last block was applied: the session empties but the portal stays
        // so the apply result remains visible above the Core empty state.
        setReview(null)
        setReviewFocusPending(false)
        break
      case 'review_closed':
        // The Core modal was closed: drop the zone and the local review. An
        // unresolved unknown apply keeps its block until reconcile.
        setReview(null)
        setPortalNode(null)
        setReviewFocusPending(false)
        if (!applyBlocked) setApplyOutcome(null)
        break
      case 'applied':
        setReview(controller.getReview())
        setApplyOutcome({
          written: event.written,
          skipped: event.skipped,
          invalid: event.invalid,
          skippedKeys: event.skippedKeys ?? [],
        })
        resultRef.current?.focus()
        break
      case 'apply_rejected':
        setApplyOutcome({ rejected: true })
        resultRef.current?.focus()
        break
      case 'apply_unknown':
        setApplyBlocked(true)
        setApplyOutcome({ unknown: true })
        resultRef.current?.focus()
        break
      case 'apply_error':
        setStatus('error')
        setErrorCode(event.code ?? 'unexpected')
        break
      case 'discarded':
        setReview(controller.getReview())
        break
      default:
        break
    }
  }

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
    }
  }, [])

  useEffect(() => {
    const handle = injectPluginStyles(PLUGIN_NAME, 'admin', styles)
    if (!handle?.ok || stylesWereRefused()) setStylesRefused(true)
    return () => handle?.release?.()
  }, [])

  // Load the current-scope eligibility block and the filter-wide open count on
  // mount and whenever the scope changes. Both are silent and fail closed.
  useEffect(() => {
    // Retire a poller of the previous editor language first, so its rows can
    // neither be emitted nor rendered in the new language (also for a switch
    // back to the authored English source language).
    controller.setLanguage(language)
    const languageChanged = previousLanguageRef.current !== language
    previousLanguageRef.current = language

    controller.clearReview()
    setReview(null)
    setPortalNode(null)
    setApplyOutcome(null)
    setApplyBlocked(false)
    setReviewFocusPending(false)
    setSuggestionCounterState('loading')
    setDismissedTaskId(null)
    setPendingStart(null)
    watchedTaskId.current = null
    if (languageChanged) {
      limitRef.current = DEFAULT_RUN_LIMIT
      setRunLimit(DEFAULT_RUN_LIMIT)
      setRun(null)
      setStatus('idle')
      setErrorCode(null)
    }
    if (language === 'en') return undefined
    void controller.load()
    // Mount/scope acquisition: the language's current run is read here, so a
    // page load, a filter/search change or a language switch renders an
    // existing queued/running, finished-with-open or failed/stopped run
    // without a start in this mount (D-07/D-09/D-10). It never starts a task
    // and never publishes or opens a review.
    void controller.loadRun(language)
    return undefined
  }, [controller, language, scopeRevision])

  useEffect(() => {
    return () => controller.stop()
  }, [controller])

  // An idle poller (a language without a run) looks again when the tab becomes
  // visible or the window regains focus — one re-check, never a background
  // poll, the same contract as the schema surface.
  useEffect(() => bindResumeOnVisible(controller, { doc: document, win: window }), [controller])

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

  // The local queued block yields to the started task's own run row.
  useEffect(() => {
    if (
      pendingStart !== null && run !== null &&
      String(run.task_id) === String(pendingStart.taskId)
    ) {
      setPendingStart(null)
    }
  }, [run, pendingStart])

  // After hiding the block, focus moves to the Review entry, else the Start
  // button, else the browse root (UI-SPEC §3).
  useEffect(() => {
    if (dismissedTaskId === null) return
    const root = browseRootRef.current
    if (!root) return
    const reviewButton = root.querySelector('[data-testid="plugin-ai-translation-admin-review"]')
    const startButton = root.querySelector('[data-testid="plugin-ai-translation-admin-start"]')
    const target = reviewButton ?? startButton ?? root
    target?.focus?.()
  }, [dismissedTaskId])

  useEffect(() => {
    if (status === 'error') errorTitleRef.current?.focus()
  }, [status])

  // Focus the review heading only after the review DOM exists. Automatic and
  // non-focus entries never set the pending flag.
  useEffect(() => {
    if (!inReview || !reviewFocusPending) return
    setReviewFocusPending(false)
    reviewHeaderRef.current?.focus()
  }, [inReview, reviewFocusPending])

  const handleStart = useCallback(async () => {
    if (status === 'starting') return
    // D-11: the Start button and the Try again button share this handler, so one
    // confirmation gate covers both. Eligible count only when it is known.
    const confirmCopy = buildStartConfirmCopy({
      surface: 'admin',
      eligibleTotal: eligibility?.state === 'eligible' ? eligibility.eligibleTotal : null,
      limit: runLimit,
      t,
    })
    const confirmed = await confirmDialog({
      title: confirmCopy.title,
      message: confirmCopy.message,
      confirmLabel: confirmCopy.confirmLabel,
    })
    if (!confirmed) return
    if (!mountedRef.current) return
    setStatus('starting')
    setErrorCode(null)
    const result = await controller.start({ maxItems: runLimit })
    if (!mountedRef.current) return
    // A start that resolves after the editor language changed belongs to the
    // language the user left: ignore it (the POST is not cancelled).
    if (isStartSuperseded(result.scope, liveScopeRef.current)) return
    if (result.ok) {
      setStatus('idle')
      setPendingStart({ taskId: result.task?.id ?? null, atMs: Date.now() })
      void controller.load()
      return
    }
    if (result.reason === 'pending' || result.reason === 'ignored' || result.reason === 'superseded') {
      setStatus('idle')
      return
    }
    setStatus(result.code === 'already_running' ? 'conflict' : 'error')
    setErrorCode(result.code ?? 'unexpected')
  }, [controller, status, eligibility, runLimit, t])

  const handleReview = useCallback(async () => {
    if (reviewBusy) return
    setReviewBusy(true)
    const result = await controller.enterReview({ focus: true })
    if (!mountedRef.current) return
    setReviewBusy(false)
    if (result.ok && result.count > 0) {
      setReview(controller.getReview())
      setApplyOutcome(null)
      if (modalCapableRef.current) {
        // E7 loading: the session is published before the modal opens, so the
        // Core frame never renders an empty-loading review.
        reviewModalRef.current?.open?.()
        setPortalNode(reviewModalRef.current?.getContainer?.() ?? null)
      }
    }
  }, [controller, reviewBusy])

  const handleApply = useCallback(async () => {
    setApplyBusy(true)
    const outcome = await controller.apply()
    if (!mountedRef.current) return
    setApplyBusy(false)
    if (outcome.status === 'confirmed') {
      setReview(controller.getReview())
      setApplyOutcome({
        written: outcome.written,
        skipped: outcome.skipped,
        invalid: outcome.invalid,
        skippedKeys: outcome.skippedKeys ?? [],
      })
      resultRef.current?.focus()
    } else if (outcome.status === 'unknown') {
      setApplyBlocked(true)
      setApplyOutcome({ unknown: true })
      resultRef.current?.focus()
    } else if (outcome.status === 'rejected') {
      setApplyOutcome({ rejected: true })
      resultRef.current?.focus()
    }
  }, [controller])

  const handleReconcile = useCallback(async () => {
    await controller.reconcile()
    if (!mountedRef.current) return
    setApplyBlocked(false)
    setApplyOutcome(null)
    setReview(controller.getReview())
  }, [controller])

  if (language === 'en') return null

  if (stylesRefused) {
    return (
      <div className="aitr-admin" data-testid="plugin-ai-translation-admin">
        <div className="aitr-styles-refused" role="alert" data-testid="plugin-ai-translation-admin-styles-refused">
          {t('styles.refused', 'The AI translation action could not be styled, so it is not shown. Manual translation still works.')}
        </div>
      </div>
    )
  }

  // The local queued block wins over any run row that is not the started task,
  // so a previous terminal run can never stay on screen after a confirmed start.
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
        counterState: suggestionCounterState,
        openCount: suggestionTotal,
        dismissedTaskId,
        watched: watchedTaskId.current === displayRun.task_id,
      })
    : null
  const running = displayRun !== null && !isTerminalOutcome(displayRun.outcome)
  const busy = status === 'starting'
  const errorCopy = errorCode ? ERROR_COPY[errorCode] : null
  const reviewRows = review?.rows ?? []
  const shown = reviewRows.length
  const total = review?.total ?? shown
  // The result block's skipped-key list survives a `review_empty`: after the
  // last block the projection is gone while the portal keeps the result.
  const skippedKeys = applyOutcome?.skippedKeys ?? []

  const handleDismiss = () => {
    if (!displayRun) return
    setDismissedTaskId(displayRun.task_id ?? null)
  }

  // One render of the review zone serves both surfaces: the plugin's own row
  // (Core <= 1.0.2) and the portal into the Core modal (1.0.3). The Back button
  // exists only on the plugin's own row; the Core Close replaces it.
  const reviewZone = (
    <>
      {inReview && (
        <>
          <p
            ref={reviewHeaderRef}
            tabIndex={-1}
            className="aitr-review-heading"
            data-testid="plugin-ai-translation-review-heading"
          >
            {shown === 1
              ? interpolateDefault(t('admin.review.heading.one', '{{count}} suggestion to review for {{language}}'), { count: shown, language })
              : interpolateDefault(t('admin.review.heading.other', '{{count}} suggestions to review for {{language}}'), { count: shown, language })}
          </p>

          {total > shown && (
            <p className="aitr-review-note" data-testid="plugin-ai-translation-review-showing">
              {interpolateDefault(
                t('admin.review.showing', 'Showing {{shown}} of {{total}} suggestions. Apply or discard these to see the rest.'),
                { shown, total },
              )}
            </p>
          )}

          {!canWrite && (
            <p className="aitr-review-notice" role="note" data-testid="plugin-ai-translation-review-readonly">
              {t('admin.review.readonly', 'You can review these suggestions. Saving or discarding them requires permission to edit translations.')}
            </p>
          )}
          {canWrite && (
            <p className="aitr-review-note">{t('admin.review.discard_help', 'Discarded suggestions are not proposed again.')}</p>
          )}

          {canWrite && (
            <div className="aitr-review-actions">
              <Button
                type="button"
                size="sm"
                className="h-auto min-h-8 whitespace-normal font-semibold"
                data-testid="plugin-ai-translation-review-apply"
                disabled={applyBusy || applyBlocked || review.drafts.length === 0}
                loading={applyBusy}
                onClick={handleApply}
              >
                {t('admin.apply', 'Apply translations')}
              </Button>
              {!modalCapable && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-auto min-h-8 whitespace-normal font-semibold"
                  data-testid="plugin-ai-translation-review-back"
                  onClick={() => {
                    leaveReview?.()
                    setReview(null)
                  }}
                >
                  {t('admin.review.back', 'Back to all texts')}
                </Button>
              )}
            </div>
          )}
        </>
      )}

      {applyOutcome?.rejected && (
        <div className="aitr-error" role="alert" ref={resultRef} tabIndex={-1} data-testid="plugin-ai-translation-apply-rejected">
          <p className="aitr-error-title">
            <LucideIcon name="circle-alert" aria-hidden="true" />
            {t('admin.apply_rejected.title', 'Translations not saved')}
          </p>
          <p className="aitr-error-body">
            {t('admin.apply_rejected.body', 'The suggestions could not be saved. Nothing was changed. Try again.')}
          </p>
        </div>
      )}

      {applyOutcome?.unknown && (
        <div className="aitr-error" role="alert" ref={resultRef} tabIndex={-1} data-testid="plugin-ai-translation-apply-unknown">
          <p className="aitr-error-title">
            <LucideIcon name="circle-alert" aria-hidden="true" />
            {t('admin.apply_unknown.title', 'Result unknown')}
          </p>
          <p className="aitr-error-body">
            {t('admin.apply_unknown.body', 'The response was interrupted, so some translations may already be saved. Refetch the suggestions before applying again.')}
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-auto min-h-8 whitespace-normal font-semibold"
            data-testid="plugin-ai-translation-apply-reconcile"
            onClick={handleReconcile}
          >
            {t('admin.apply_unknown.reconcile', 'Refetch suggestions')}
          </Button>
        </div>
      )}

      {applyOutcome && !applyOutcome.rejected && !applyOutcome.unknown && (
        <div className="aitr-result" role="status" ref={resultRef} tabIndex={-1} data-testid="plugin-ai-translation-apply-result">
          <p className="aitr-result-title">
            <LucideIcon name="circle-check" aria-hidden="true" />
            {applyOutcome.written === 1
              ? interpolateDefault(t('admin.apply_result.one', '{{written}} translation saved.'), { written: applyOutcome.written })
              : interpolateDefault(t('admin.apply_result.other', '{{written}} translations saved.'), { written: applyOutcome.written })}
          </p>
          {applyOutcome.skipped > 0 && (
            <p className="aitr-result-body">
              {interpolateDefault(t('admin.apply_skipped', '{{skipped}} skipped because the text was filled in the meantime.'), { skipped: applyOutcome.skipped })}
            </p>
          )}
          {applyOutcome.invalid > 0 && (
            <p className="aitr-result-body">
              {interpolateDefault(t('admin.apply_invalid', '{{invalid}} not saved; see the marked rows.'), { invalid: applyOutcome.invalid })}
            </p>
          )}
          {skippedKeys.length > 0 && (
            <div className="aitr-skipped">
              <p className="aitr-skipped-label">{t('admin.skipped_label', 'Skipped keys')}</p>
              <ul className="aitr-skipped-list">
                {skippedKeys.map((key) => (
                  <li key={key} className="aitr-skipped-key">{key}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </>
  )

  // The modal is open: the plugin hands its review zone to the Core frame
  // through the host container (D-02). The zone keeps its own `.aitr-admin`
  // root so admin.css applies inside the dialog; the old row id and the Back
  // button do not exist here, and an empty review keeps the result visible.
  if (portalNode) {
    return createPortal(
      <div className="aitr-admin aitr-admin-review" data-testid="plugin-ai-translation-admin-review-zone">
        {reviewZone}
      </div>,
      portalNode,
    )
  }

  if (inReview) {
    return (
      <div className="aitr-admin aitr-admin-review" data-testid="plugin-ai-translation-admin">
        {reviewZone}
      </div>
    )
  }

  // Browse view.
  const showStart = eligibility !== null && eligibility.state === 'eligible' && !running

  return (
    <div className="aitr-admin" data-testid="plugin-ai-translation-admin" ref={browseRootRef} tabIndex={-1}>
      <div className="aitr-admin-row">
        {showStart && (
          <>
            <label htmlFor="aitr-admin-limit" className="aitr-admin-limit-label">
              {t('admin.limit.label', 'At most')}
            </label>
            <SelectInput
              id="aitr-admin-limit"
              data-testid="plugin-ai-translation-admin-limit"
              className="h-8 w-auto py-0"
              value={String(runLimit)}
              options={RUN_LIMIT_OPTIONS.map((value) => ({
                value: String(value),
                label: interpolateDefault(
                  t('admin.limit.option', '{{count}} texts'),
                  { count: value },
                ),
              }))}
              disabled={busy}
              onChange={(event) => {
                const next = Number(event.target.value)
                if (!RUN_LIMIT_OPTIONS.includes(next)) return
                setRunLimit(next)
              }}
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              leftIcon="sparkles"
              className="h-auto min-h-8 whitespace-normal font-semibold"
              data-testid="plugin-ai-translation-admin-start"
              disabled={busy}
              loading={busy}
              onClick={handleStart}
            >
              {t('admin.action', 'Translate with AI')}
            </Button>
          </>
        )}
        {suggestionTotal > 0 && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-auto min-h-8 whitespace-normal font-semibold"
            data-testid="plugin-ai-translation-admin-review"
            aria-haspopup={modalCapable ? 'dialog' : undefined}
            disabled={reviewBusy}
            loading={reviewBusy}
            onClick={handleReview}
          >
            {suggestionTotal === 1
              ? interpolateDefault(t('admin.review.one', 'Review {{count}} suggestion'), { count: suggestionTotal })
              : interpolateDefault(t('admin.review.other', 'Review {{count}} suggestions'), { count: suggestionTotal })}
          </Button>
        )}
      </div>

      {eligibility?.state === 'eligible' && (
        <p className="aitr-eligible" data-testid="plugin-ai-translation-admin-eligible">
          {eligibility.eligibleTotal === 1
            ? interpolateDefault(
                t(
                  'admin.eligible.one',
                  '{{count}} missing text in this filter can be translated. One run covers up to {{limit}}.',
                ),
                { count: eligibility.eligibleTotal, limit: runLimit },
              )
            : interpolateDefault(
                t(
                  'admin.eligible.other',
                  '{{count}} missing texts in this filter can be translated. One run covers up to {{limit}}.',
                ),
                { count: eligibility.eligibleTotal, limit: runLimit },
              )}
        </p>
      )}

      {eligibility?.state === 'none_missing' && (
        <p className="aitr-helper" data-testid="plugin-ai-translation-admin-none">
          {t('admin.nothing_missing', 'No missing translations in this filter.')}
        </p>
      )}

      {eligibility?.state === 'missing_not_eligible' && (
        <p className="aitr-helper" data-testid="plugin-ai-translation-admin-ineligible">
          {t('admin.missing_not_eligible', "The missing texts in this filter can't be translated with AI. They are technical strings, already have an open suggestion, or were discarded before. Translate them manually.")}
        </p>
      )}

      {displayRun && block?.visible && (
        <RunStatus
          run={displayRun}
          surface="admin"
          languageName={language}
          hasRunRow={displayRun === run && run !== null}
          startedAtMs={pendingStart?.atMs ?? null}
          pendingTaskId={pendingStart?.taskId ?? null}
          onDismiss={block.dismissible ? handleDismiss : null}
        />
      )}

      {status === 'conflict' && (
        <div className="aitr-notice" role="status" data-testid="plugin-ai-translation-admin-conflict">
          <LucideIcon name="clock" aria-hidden="true" />
          <span>
            {interpolateDefault(t('admin.conflict.body', 'An AI translation for {{language}} is already in progress. Wait for it to finish, then start the next block.'), { language })}
          </span>
        </div>
      )}

      {status === 'error' && errorCopy && (
        <div className="aitr-error" role="alert" data-testid="plugin-ai-translation-admin-error">
          <p ref={errorTitleRef} tabIndex={-1} className="aitr-error-title" data-testid="plugin-ai-translation-admin-error-title">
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
              data-testid="plugin-ai-translation-admin-retry"
              onClick={handleStart}
            >
              {t('error.try_again', 'Try again')}
            </Button>
          )}
        </div>
      )}
    </div>
  )
}
