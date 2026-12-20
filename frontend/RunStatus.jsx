// Phase 307 (AITR-02/03, S2/S3), Phase 340 (AITR-04/05/06): the shared, honest
// run status/summary block.
//
// One surface shows one run at a time. It renders a queued/indeterminate state,
// a determinate running state with a real progress bar, or a terminal summary —
// from the plugin's own safe status projection. Counters are the entity/text
// units of that projection; the "items"/"texts" noun in every locale names
// exactly what the server persists and counts. A finished result carries the
// hide control; only queued/running icons spin; after two minutes without
// progress the worker/stall hint appears inside the block.
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Button,
  LucideIcon,
  interpolateDefault,
  useCan,
  useFormatDateTime,
  usePluginTranslation,
} from '@indramesh/plugin-api'

import { WORKER_HINT_MS, runHintState, runOutcomeView } from './translation-state.js'

const PLUGIN_NAME = 'ai-translation'

// Fixed English defaults so a missing catalog entry still renders safe copy.
const DEFAULTS = {
  schema: {
    queued: {
      title: 'Translation queued',
      body: 'The run starts shortly. You can leave this page.',
    },
    running: {
      title: 'Translation running',
      body: '{{processed}} of {{total}} items processed. You can leave this page; the run continues.',
    },
    finished: {
      title: 'Last run finished',
      body: '{{generated}} suggestions created, {{skipped}} items skipped. Choose Review suggestions to check and apply them.',
    },
    partial: {
      title: 'Last run partly finished',
      body: '{{generated}} suggestions created; {{failed}} items could not be translated. Review the created suggestions, then start again to retry the rest.',
    },
    provider_stop: {
      title: 'Last run stopped',
      body: 'The AI service was unavailable after {{processed}} of {{total}} items. {{generated}} suggestions created before that are kept. Try again later.',
    },
    cancelled: {
      title: 'Last run cancelled',
      body: 'Cancelled after {{processed}} of {{total}} items. {{generated}} suggestions created before cancelling are kept.',
    },
    failed: {
      title: 'Last run failed',
      body: 'The run stopped unexpectedly. Suggestions created before that are kept. Open the task details for the log, or start again.',
    },
  },
  admin: {
    queued: {
      title: 'Translation queued',
      body: 'The run starts shortly. You can change the filter or leave this page; the run continues.',
    },
    running: {
      title: 'Translating {{language}}',
      body: '{{processed}} of {{total}} texts processed. You can change the filter or leave this page; the run continues.',
    },
    finished: {
      title: 'Last run finished',
      body: '{{generated}} suggestions created, {{skipped}} texts skipped. Review them before they are saved.',
    },
    partial: {
      title: 'Last run partly finished',
      body: '{{generated}} suggestions created; {{failed}} texts could not be translated. Start again to retry the rest.',
    },
    provider_stop: {
      title: 'Last run stopped',
      body: 'The AI service was unavailable after {{processed}} of {{total}} texts. {{generated}} suggestions created before that are kept. Try again later.',
    },
    cancelled: {
      title: 'Last run cancelled',
      body: 'Cancelled after {{processed}} of {{total}} texts. {{generated}} suggestions created before cancelling are kept.',
    },
    failed: {
      title: 'Last run failed',
      body: 'The run stopped unexpectedly. Suggestions created before that are kept. Open the task details for the log, or start again.',
    },
  },
}

// The worker/stall hint copy (UI-SPEC §2). Information, not an error.
const HINT_DEFAULTS = {
  waiting_worker: {
    title: 'Waiting for a worker',
    body: 'The run has not started after 2 minutes. It starts as soon as a worker is free, and nothing is lost while it waits. If it keeps waiting, ask an administrator to check the worker.',
  },
  stalled: {
    title: 'No progress for over 2 minutes',
    body: 'The AI service may be slow, or the worker may have stopped. Suggestions created so far are kept. If nothing changes, ask an administrator to check the task.',
  },
}

function values(view, languageName) {
  return {
    processed: view.processed,
    total: view.total ?? view.processed,
    generated: view.generated,
    skipped: view.skipped,
    failed: view.failed,
    language: languageName,
  }
}

// The task log only helps when something went wrong; a clean run links nowhere.
const TASK_LINK_OUTCOMES = new Set(['partial', 'provider_stop', 'failed'])

export default function RunStatus({
  run,
  surface = 'schema',
  languageName = '',
  openCount = null,
  onDismiss = null,
  startedAtMs = null,
  pendingTaskId = null,
  hasRunRow = true,
}) {
  const { t } = usePluginTranslation(PLUGIN_NAME)
  const canReadTasks = useCan('tasks', 'read')
  const formatDateTime = useFormatDateTime()

  const view = runOutcomeView(run)
  const copy = DEFAULTS[surface] ?? DEFAULTS.schema
  const fallback = copy[view.key] ?? copy.running
  const prefix = surface === 'admin' ? 'admin.run' : 'schema.run'
  const scope = values(view, languageName)

  const title = interpolateDefault(
    t(`${prefix}.${view.key}.title`, fallback.title),
    scope,
  )
  // Once every suggestion of the schema is reviewed, "review them below" would
  // point at an empty list.
  const allReviewed =
    surface === 'schema' && openCount === 0 && view.generated > 0 &&
    (view.key === 'finished' || view.key === 'partial')
  const body = allReviewed
    ? interpolateDefault(
        t('schema.run.reviewed.body', '{{generated}} suggestions created. All of them have been reviewed.'),
        scope,
      )
    : interpolateDefault(
        t(`${prefix}.${view.key}.body`, fallback.body),
        scope,
      )

  const dismissLabel = t('run.dismiss', 'Hide this result')

  // Time bookkeeping for the 2-minute hint, driven by this mount:
  // - reset when the task changes;
  // - `queuedSinceMs` from the run's own start time, else the confirmed start
  //   click, else the moment this mount first saw the queued state;
  // - `lastProgressAtMs` from the last `attempted` change this mount observed.
  const taskIdRef = useRef(null)
  const firstSeenRef = useRef(0)
  const lastProgressRef = useRef(0)
  const lastProcessedRef = useRef(null)
  const taskKey = view.taskId ?? null
  if (taskIdRef.current !== taskKey) {
    taskIdRef.current = taskKey
    firstSeenRef.current = Date.now()
    lastProgressRef.current = Date.now()
    lastProcessedRef.current = view.processed
  } else if (lastProcessedRef.current !== view.processed) {
    lastProcessedRef.current = view.processed
    lastProgressRef.current = Date.now()
  }

  const parsedStartedAt = Date.parse(view.startedAt)
  const queuedSinceMs = Number.isFinite(parsedStartedAt)
    ? parsedStartedAt
    : (Number.isFinite(startedAtMs) ? startedAtMs : firstSeenRef.current)
  const lastProgressAtMs = lastProgressRef.current

  // A tick counter lets the hint appear at the 2-minute mark without a run
  // change; the single timer below is cleared on every state change/unmount.
  const [, setClockTick] = useState(0)
  const hint = runHintState({
    view,
    hasRunRow,
    queuedSinceMs,
    lastProgressAtMs,
    nowMs: Date.now(),
  })

  useEffect(() => {
    if (view.key !== 'queued' && view.key !== 'running') return undefined
    const isQueuedWithoutProgress = view.key === 'queued' &&
      (hasRunRow !== true || view.processed === 0)
    const deadlines = []
    if (isQueuedWithoutProgress && Number.isFinite(queuedSinceMs)) {
      deadlines.push(queuedSinceMs + WORKER_HINT_MS)
    }
    if ((view.key === 'running' || (view.key === 'queued' && view.processed > 0)) && Number.isFinite(lastProgressAtMs)) {
      deadlines.push(lastProgressAtMs + WORKER_HINT_MS)
    }
    if (deadlines.length === 0) return undefined
    const nextDeadline = Math.min(...deadlines)
    const wait = Math.max(0, nextDeadline - Date.now()) + 50
    const timer = setTimeout(() => setClockTick((tick) => tick + 1), wait)
    return () => clearTimeout(timer)
  }, [
    view.key,
    view.processed,
    view.taskId,
    hasRunRow,
    queuedSinceMs,
    lastProgressAtMs,
  ])

  const titleClass =
    view.tone === 'error' ? 'aitr-run-title aitr-run-title-error' : 'aitr-run-title'
  const iconClass = view.spins ? 'aitr-run-icon aitr-run-icon-spin' : 'aitr-run-icon'
  const hintCopy = hint ? HINT_DEFAULTS[hint] : null
  const hintPrefix = hint === 'waiting_worker' ? 'run.waiting_worker' : 'run.stalled'
  const hintTaskId = view.taskId ?? pendingTaskId ?? null

  return (
    <div className="aitr-run" data-testid={`plugin-ai-translation-run-${surface}`}>
      <div className="aitr-run-head">
        <p className={titleClass} role="status" aria-live="polite">
          <LucideIcon name={view.icon} className={iconClass} aria-hidden="true" />
          {title}
        </p>
        {view.key === 'finished' && onDismiss && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-8 w-8"
            leftIcon="x"
            aria-label={dismissLabel}
            title={dismissLabel}
            data-testid={`plugin-ai-translation-run-dismiss-${surface}`}
            onClick={onDismiss}
          />
        )}
      </div>
      <p className="aitr-run-body">{body}</p>

      {view.determinate && (view.key === 'running' || view.key === 'queued') && (
        <div
          className="aitr-run-bar"
          role="progressbar"
          aria-valuenow={view.processed}
          aria-valuemin={0}
          aria-valuemax={view.total}
          data-testid={`plugin-ai-translation-run-bar-${surface}`}
        >
          <span
            className="aitr-run-bar-fill"
            style={{ width: `${Math.min(100, Math.round((view.processed / view.total) * 100))}%` }}
          />
        </div>
      )}

      {view.indeterminate && (
        <div
          className="aitr-run-bar"
          role="progressbar"
          aria-label={title}
          data-testid={`plugin-ai-translation-run-bar-indeterminate-${surface}`}
        >
          <span className="aitr-run-bar-indeterminate" />
        </div>
      )}

      {hintCopy && (
        <div
          className="aitr-run-hint"
          role="status"
          data-testid={`plugin-ai-translation-run-hint-${surface}`}
        >
          <p className="aitr-run-hint-title">
            <LucideIcon name="clock" aria-hidden="true" />
            {t(`${hintPrefix}.title`, hintCopy.title)}
          </p>
          <p className="aitr-run-hint-body">{t(`${hintPrefix}.body`, hintCopy.body)}</p>
          {hintTaskId !== null && canReadTasks && (
            <Link
              className="aitr-run-link"
              to={`/tasks/${hintTaskId}`}
              data-testid={`plugin-ai-translation-run-hint-link-${surface}`}
            >
              {t('run.task_link', 'Open task details')}
            </Link>
          )}
        </div>
      )}

      {view.startedAt && (
        <p className="aitr-run-started">
          {interpolateDefault(t('run.started', 'Started {{datetime}}'), {
            datetime: formatDateTime(view.startedAt),
          })}
        </p>
      )}

      {view.taskId && canReadTasks && TASK_LINK_OUTCOMES.has(view.key) && (
        <Link className="aitr-run-link" to={`/tasks/${view.taskId}`} data-testid={`plugin-ai-translation-task-link-${surface}`}>
          {t('run.task_link', 'Open task details')}
        </Link>
      )}
    </div>
  )
}
