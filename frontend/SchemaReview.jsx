// The schema section's review dialog: every open data proposal of this schema
// the caller may read, laid out as translator's-workbench segments (source on
// the left, editable suggestion on the right) and opened from the section's
// review entry. Saving goes through the same per-entity apply/discard routes as
// the translation panels, so the Core write rules stay in one place.
//
// The component is always mounted inside the section's `.aitr-schema` root so
// the scoped sheet styles it (top-layer rendering does not change DOM
// ancestry). It fetches only while `open` is true and drops rows, drafts,
// outcome and baselines when it closes.
import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import {
  Button,
  TextInput,
  api,
  confirmDialog,
  interpolateDefault,
  useObject,
  useObjectType,
  usePluginTranslation,
} from '@indramesh/plugin-api'

import { SCHEMA_SUGGESTIONS_PATH, PLUGIN_PREFIX } from './translation-state.js'

const PLUGIN_NAME = 'ai-translation'

const TYPE_LABELS = {
  object_type: 'ObjectType',
  object_type_attribute: 'Attribute',
  select_option: 'Select option',
  object_value: 'Value',
  status: 'Status',
  reference_type: 'Reference type',
}

// The host lists that show a translated name, refreshed after a save so the
// sidebar tree and tables pick up the new text without a reload.
const ENTITY_QUERY_KEYS = {
  object_type: ['object-types'],
  object_type_attribute: ['object-type-attributes'],
  select_option: ['object-type-attributes'],
  object_value: ['objects'],
  status: ['statuses'],
  reference_type: ['reference-types'],
}

function scopeParams(item) {
  return { translation_type: item.translation_type, entity_id: item.entity_id }
}

function OwnerLink({ item }) {
  const { t } = usePluginTranslation(PLUGIN_NAME)
  const object = useObject(item.object_id ?? undefined)
  const objectType = useObjectType(item.object_id ? undefined : item.object_type_id ?? undefined)
  const typeLabel = t(`review.type.${item.translation_type}`, TYPE_LABELS[item.translation_type] ?? item.translation_type)

  if (item.object_id) {
    return (
      <span className="aitr-review-owner">
        <Link to={`/browse/objects/${item.object_id}`} className="aitr-review-link">
          {object.data?.name ?? t('review.object', 'Object')}
        </Link>
        <span className="aitr-review-type">{typeLabel}</span>
      </span>
    )
  }
  if (item.object_type_id) {
    return (
      <span className="aitr-review-owner">
        <Link to={`/browse/object-types/${item.object_type_id}`} className="aitr-review-link">
          {objectType.data?.name ?? t('review.type.object_type', 'ObjectType')}
        </Link>
        <span className="aitr-review-type">{typeLabel}</span>
      </span>
    )
  }
  return (
    <span className="aitr-review-owner">
      <span className="aitr-review-type">{typeLabel}</span>
    </span>
  )
}

export default function SchemaReview({ open, onClose, schemaId, openCount, onChanged }) {
  const { t } = usePluginTranslation(PLUGIN_NAME)
  const queryClient = useQueryClient()
  const dialogRef = useRef(null)
  const titleRef = useRef(null)
  const outcomeRef = useRef(null)
  const mountedRef = useRef(true)
  const pendingFocusRef = useRef(null)
  const titleId = useId()
  const hintId = useId()

  const [items, setItems] = useState(null)
  const [hasMore, setHasMore] = useState(false)
  const [drafts, setDrafts] = useState({})
  // The value each row had when this dialog session first loaded it: the
  // "Edited" marker and, in a later task, the dirty guard both compare against
  // it. Cleared whenever the dialog closes or the schema changes.
  const [baselines, setBaselines] = useState({})
  const [busy, setBusy] = useState(false)
  const [outcome, setOutcome] = useState(null)
  // Per-row discard failures stay with their row instead of collapsing into
  // the block-wide outcome line (UI-SPEC §5 "Row message").
  const [discardErrors, setDiscardErrors] = useState({})
  const [loadError, setLoadError] = useState(false)

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
    }
  }, [])

  const load = useCallback(async () => {
    if (!schemaId) return
    setLoadError(false)
    try {
      const response = await api.get(SCHEMA_SUGGESTIONS_PATH, { params: { schema_id: schemaId } })
      if (!mountedRef.current) return
      const nextItems = response?.data?.items ?? []
      setItems(nextItems)
      setHasMore(response?.data?.has_more === true)
      setBaselines((current) => {
        const next = { ...current }
        for (const item of nextItems) {
          if (!(item.suggestion_id in next)) next[item.suggestion_id] = item.proposed_text ?? ''
        }
        return next
      })
    } catch {
      if (!mountedRef.current) return
      setItems(null)
      setLoadError(true)
    }
  }, [schemaId])

  // The native dialog owns the focus trap and the inert page; React only
  // mirrors the `open` flag. Focus lands on the heading so title and hint are
  // read first.
  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (open) {
      if (!dialog.open) dialog.showModal()
      titleRef.current?.focus()
    } else if (dialog.open) {
      dialog.close()
    }
  }, [open])

  // A closed dialog holds no rows, drafts, baselines or outcome: the next open
  // (or another schema) starts clean instead of flashing the previous schema's
  // suggestions.
  useEffect(() => {
    if (open) return
    setItems(null)
    setHasMore(false)
    setDrafts({})
    setBaselines({})
    setOutcome(null)
    setDiscardErrors({})
    setLoadError(false)
    setBusy(false)
    pendingFocusRef.current = null
  }, [open, schemaId])

  // Load on open only; the closed dialog never calls the suggestion endpoint.
  useEffect(() => {
    if (!open || !schemaId) return
    void load()
  }, [open, schemaId, load])

  // Focus follows the segment list after a write: next row's input, else the
  // previous row's, else the heading. Apply all N focuses the outcome line.
  useEffect(() => {
    if (busy) return
    const pending = pendingFocusRef.current
    if (!pending) return
    pendingFocusRef.current = null
    if (pending.kind === 'outcome') {
      outcomeRef.current?.focus()
      return
    }
    const dialog = dialogRef.current
    if (pending.kind === 'discard') {
      const id =
        typeof CSS !== 'undefined' && CSS.escape ? CSS.escape(pending.id) : String(pending.id)
      dialog
        ?.querySelector(
          `[data-suggestion-id="${id}"] [data-testid="plugin-ai-translation-review-discard"]`,
        )
        ?.focus()
      return
    }
    const inputs = dialog ? dialog.querySelectorAll('.aitr-dialog-target input') : []
    if (inputs.length === 0) {
      titleRef.current?.focus()
      return
    }
    inputs[Math.min(pending.index, inputs.length - 1)]?.focus()
  }, [busy, items, outcome])

  const valueOf = (item) => drafts[item.suggestion_id] ?? item.proposed_text ?? ''

  const edited = (item) =>
    item.can_update === true &&
    baselines[item.suggestion_id] !== undefined &&
    valueOf(item) !== baselines[item.suggestion_id]

  // Read-only rows never count: nothing they show can be lost.
  const dirtyRows = (items ?? []).filter((item) => edited(item))

  // Every close path (header ×, footer Close, Escape) runs the same guard.
  // `false` from the confirm keeps the dialog open and returns focus to the
  // control that tried to close it; only `true` drops the drafts.
  const requestClose = async () => {
    const dirtyCount = dirtyRows.length
    if (dirtyCount === 0) {
      onClose?.()
      return
    }
    const trigger = typeof document !== 'undefined' ? document.activeElement : null
    const confirmed = await confirmDialog({
      danger: true,
      title: t('review.dirty.title', 'Close without applying?'),
      message: interpolateDefault(
        t(
          dirtyCount === 1 ? 'review.dirty.body.one' : 'review.dirty.body.other',
          dirtyCount === 1
            ? 'You edited {{count}} suggestion that is not applied yet. If you close now, the edit is lost. The suggestion stays open for review.'
            : 'You edited {{count}} suggestions that are not applied yet. If you close now, the edits are lost. The suggestions stay open for review.',
        ),
        { count: dirtyCount },
      ),
      confirmLabel: t('review.dirty.confirm', 'Close and lose edits'),
      cancelLabel: t('review.dirty.cancel', 'Keep reviewing'),
    })
    if (!mountedRef.current) return
    if (!confirmed) {
      trigger?.focus?.()
      return
    }
    setDrafts({})
    setBaselines({})
    setDiscardErrors({})
    onClose?.()
  }

  const apply = async (selected, { all = false } = {}) => {
    const groups = new Map()
    for (const item of selected) {
      const value = valueOf(item).trim()
      if (!value) continue
      const key = `${item.translation_type}:${item.entity_id}`
      if (!groups.has(key)) groups.set(key, { item, entries: [] })
      groups.get(key).entries.push({ suggestion_id: item.suggestion_id, value })
    }
    if (groups.size === 0) return
    const index = items ? items.findIndex((item) => item.suggestion_id === selected[0]?.suggestion_id) : 0
    setBusy(true)
    setOutcome(null)
    pendingFocusRef.current = all ? { kind: 'outcome' } : { kind: 'row', index: Math.max(index, 0) }
    let written = 0
    let skipped = 0
    let failed = 0
    for (const { item, entries } of groups.values()) {
      try {
        const response = await api.post(
          `${PLUGIN_PREFIX}/data/apply`,
          { items: entries },
          { params: scopeParams(item) },
        )
        const writtenHere = response?.data?.written ?? 0
        written += writtenHere
        const entityKey = ENTITY_QUERY_KEYS[item.translation_type]
        if (writtenHere > 0) {
          queryClient.invalidateQueries({
            queryKey: ['translations', { translationType: item.translation_type, entityId: item.entity_id }],
          })
          if (entityKey) queryClient.invalidateQueries({ queryKey: entityKey })
        }
        skipped += response?.data?.skipped ?? 0
        failed += response?.data?.invalid ?? 0
      } catch {
        failed += entries.length
      }
    }
    if (!mountedRef.current) return
    setOutcome({ written, skipped, failed })
    await load()
    if (!mountedRef.current) return
    setBusy(false)
    onChanged?.()
  }

  const discard = async (item) => {
    const index = items ? items.findIndex((entry) => entry.suggestion_id === item.suggestion_id) : 0
    setBusy(true)
    setOutcome(null)
    setDiscardErrors((current) => {
      if (!(item.suggestion_id in current)) return current
      const next = { ...current }
      delete next[item.suggestion_id]
      return next
    })
    pendingFocusRef.current = { kind: 'row', index: Math.max(index, 0) }
    let discarded = true
    try {
      await api.delete(`${PLUGIN_PREFIX}/data/suggestions/${item.suggestion_id}`, {
        params: scopeParams(item),
      })
    } catch {
      discarded = false
    }
    if (!mountedRef.current) return
    if (discarded) {
      await load()
    } else {
      // The row stays; its own alert line explains the failure and focus stays
      // on its Discard button.
      setDiscardErrors((current) => ({ ...current, [item.suggestion_id]: true }))
      pendingFocusRef.current = { kind: 'discard', id: item.suggestion_id }
    }
    if (!mountedRef.current) return
    setBusy(false)
    onChanged?.()
  }

  const updatable = (items ?? []).filter((item) => item.can_update)
  const count = openCount ?? updatable.length
  const showEmpty = items !== null && items.length === 0 && !hasMore && !loadError && !busy

  return (
    <dialog
      ref={dialogRef}
      className="aitr-dialog"
      data-testid="plugin-ai-translation-review-dialog"
      aria-labelledby={titleId}
      aria-describedby={hintId}
      onCancel={(event) => {
        event.preventDefault()
        void requestClose()
      }}
    >
      <div className="aitr-dialog-header">
        <div className="aitr-dialog-heading">
          <h2 id={titleId} ref={titleRef} tabIndex={-1} className="aitr-dialog-title">
            {t('review.dialog_title', 'Review suggestions')}
          </h2>
          <p id={hintId} className="aitr-dialog-hint">
            {t(
              'review.dialog_hint',
              'Edit a suggestion if needed, then apply it. Nothing is saved before that.',
            )}
          </p>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-8 w-8"
          leftIcon="x"
          aria-label={t('review.close_label', 'Close review')}
          title={t('review.close_label', 'Close review')}
          onClick={() => void requestClose()}
        />
      </div>

      <div className="aitr-dialog-toolbar">
        <p className="aitr-dialog-count">
          {count === 1
            ? t('schema.open_count.one', '{{count}} suggestion is waiting for review in this schema.', {
                count,
              })
            : t('schema.open_count.other', '{{count}} suggestions are waiting for review in this schema.', {
                count,
              })}
        </p>
        {updatable.length > 1 && (
          <Button
            type="button"
            variant="primary"
            size="sm"
            data-testid="plugin-ai-translation-review-apply-all"
            disabled={busy}
            loading={busy}
            onClick={() => apply(updatable, { all: true })}
          >
            {interpolateDefault(t('review.apply_all', 'Apply all {{count}}'), {
              count: updatable.length,
            })}
          </Button>
        )}
        {outcome && (
          <p
            className="aitr-review-outcome"
            role="status"
            tabIndex={-1}
            ref={outcomeRef}
            data-testid="plugin-ai-translation-review-outcome"
          >
            {interpolateDefault(
              t(
                'review.outcome',
                '{{written}} saved, {{skipped}} skipped because a translation already exists, {{failed}} not saved.',
              ),
              outcome,
            )}
          </p>
        )}
      </div>

      <div className="aitr-dialog-body">
        {items === null && !loadError && (
          <p className="aitr-dialog-state" role="status">
            {t('review.loading', 'Loading suggestions…')}
          </p>
        )}

        {loadError && (
          <div className="aitr-dialog-state" role="alert">
            <p className="aitr-dialog-state-title">
              {t('review.load_error.title', 'Suggestions could not be loaded')}
            </p>
            <p className="aitr-dialog-state-body">
              {t(
                'review.load_error.body',
                'Nothing was changed. Try again, or close this window and open it later.',
              )}
            </p>
            <Button type="button" variant="outline" size="sm" onClick={() => void load()}>
              {t('error.try_again', 'Try again')}
            </Button>
          </div>
        )}

        {items !== null && items.length > 0 && (
          <>
            <div className="aitr-dialog-heads">
              <span>{t('review.column.source', 'Original')}</span>
              <span>{t('review.column.target', 'Suggestion')}</span>
            </div>
            <ul className="aitr-dialog-list">
              {items.map((item) => (
                <li
                  key={item.suggestion_id}
                  className="aitr-dialog-segment"
                  data-suggestion-id={item.suggestion_id}
                  data-testid="plugin-ai-translation-review-row"
                >
                  <div className="aitr-dialog-context">
                    <OwnerLink item={item} />
                  </div>
                  <div className="aitr-dialog-source">{item.source_text}</div>
                  <div className="aitr-dialog-target">
                    <div className="aitr-dialog-target-line">
                      <span className="aitr-review-lang">{item.language_code.toUpperCase()}</span>
                      {item.can_update ? (
                        <TextInput
                          aria-label={interpolateDefault(
                            t('review.value_label', 'Translation ({{language}})'),
                            { language: item.language_code.toUpperCase() },
                          )}
                          className="aitr-review-input"
                          value={valueOf(item)}
                          disabled={busy}
                          onChange={(event) =>
                            setDrafts((current) => ({
                              ...current,
                              [item.suggestion_id]: event.target.value,
                            }))
                          }
                        />
                      ) : (
                        <span
                          className="aitr-dialog-value"
                          data-testid={`plugin-ai-translation-review-value-${item.suggestion_id}`}
                        >
                          {valueOf(item)}
                        </span>
                      )}
                    </div>
                    {!item.can_update && (
                      <p className="aitr-dialog-note">
                        {t(
                          'review.no_permission',
                          'You can view this suggestion but not apply or discard it.',
                        )}
                      </p>
                    )}
                    {discardErrors[item.suggestion_id] && (
                      <p
                        className="aitr-dialog-row-error"
                        role="alert"
                        data-testid={`plugin-ai-translation-review-discard-failed-${item.suggestion_id}`}
                      >
                        {t('review.discard_failed', 'The suggestion was not discarded. Try again.')}
                      </p>
                    )}
                  </div>
                  <div className="aitr-dialog-edited">
                    {edited(item) && (
                      <span className="aitr-review-edited">{t('review.edited', 'Edited')}</span>
                    )}
                  </div>
                  {item.can_update && (
                    <div className="aitr-dialog-actions">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        data-testid="plugin-ai-translation-review-discard"
                        disabled={busy}
                        onClick={() => discard(item)}
                      >
                        {t('review.discard', 'Discard suggestion')}
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        leftIcon="check"
                        data-testid="plugin-ai-translation-review-apply"
                        disabled={busy || !valueOf(item).trim()}
                        onClick={() => apply([item])}
                      >
                        {t('review.apply', 'Apply')}
                      </Button>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </>
        )}

        {showEmpty && (
          <div className="aitr-dialog-state">
            <p className="aitr-dialog-state-title">
              {t('review.empty.title', 'Nothing left to review')}
            </p>
            <p className="aitr-dialog-state-body">
              {t(
                'review.empty.body',
                'Every suggestion in this schema is applied or discarded. Start a new run to get more.',
              )}
            </p>
          </div>
        )}
      </div>

      <div className="aitr-dialog-footer">
        <div className="aitr-dialog-more">
          {hasMore && (
            <p className="aitr-helper" data-testid="plugin-ai-translation-review-more">
              {t(
                'review.more',
                'More suggestions are waiting. They appear in this list as you apply or discard these.',
              )}
            </p>
          )}
        </div>
        <Button type="button" variant="outline" size="sm" onClick={() => void requestClose()}>
          {t('review.close', 'Close')}
        </Button>
      </div>
    </dialog>
  )
}
