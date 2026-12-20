import { Button as e, CheckboxField as t, LucideIcon as n, SelectInput as r, TextInput as i, api as a, confirmDialog as o, injectPluginStyles as s, interpolateDefault as c, useCan as l, useFormatDateTime as u, useObject as d, useObjectType as f, usePluginTranslation as p } from "@indramesh/plugin-api";
import { useCallback as m, useEffect as h, useId as g, useMemo as _, useRef as v, useState as y } from "react";
import { Fragment as b, jsx as x, jsxs as S } from "react/jsx-runtime";
import { Link as C } from "react-router-dom";
import { useQueryClient as w } from "@tanstack/react-query";
import { createPortal as T } from "react-dom";
// ../plugins/ai-translation/frontend/locales/en.json
var E = {
	"panel.action": "Translate with AI",
	"panel.pending": "Preparing suggestions…",
	"panel.nothing_eligible": "All target fields are filled or edited. Nothing to suggest.",
	"panel.prerequisite": "Enable at least two languages for this schema to translate statuses and reference types.",
	"panel.conflict": "Suggestions for this item or its schema are already being prepared. Try again when that has finished.",
	"schema.heading": "AI translation",
	"schema.tab": "AI-Translation",
	"schema.intro": "Suggests missing translations for the kinds you select below (ObjectTypes, attributes, select options, object values, statuses and reference types) in every enabled target language. You review every suggestion before it is saved; nothing is saved automatically.",
	"schema.kinds.legend": "Translate",
	"schema.kinds.object_type": "ObjectTypes",
	"schema.kinds.object_type_attribute": "Attributes",
	"schema.kinds.select_option": "Select options",
	"schema.kinds.object_value": "Object values",
	"schema.kinds.status": "Statuses",
	"schema.kinds.reference_type": "Reference types",
	"schema.kinds.none_selected": "Select at least one kind to check or start a run.",
	"schema.missing.loading": "Counting missing translations…",
	"schema.missing.one": "{{count}} missing translation in this selection.",
	"schema.missing.other": "{{count}} missing translations in this selection.",
	"schema.missing.none": "No missing translations in this selection.",
	"schema.missing.waiting.one": "{{count}} of them already has a suggestion waiting for review.",
	"schema.missing.waiting.other": "{{count}} of them already have a suggestion waiting for review.",
	"schema.missing.all_waiting": "Every missing translation in this selection already has a suggestion waiting for review.",
	"schema.missing.at_least": "At least {{count}} missing translations in this selection. The check stopped at {{limit}} items that need a translation.",
	"schema.open_count.one": "{{count}} suggestion is waiting for review in this schema.",
	"schema.open_count.other": "{{count}} suggestions are waiting for review in this schema.",
	"schema.review.open": "Review suggestions",
	"schema.empty.title": "No AI translation run yet",
	"schema.empty.body": "Start a run to get suggestions for missing translations. You review and apply them before anything is saved.",
	"schema.start": "Translate schema with AI",
	"schema.prerequisite": "Enable at least one target language for this schema to request translations.",
	"schema.limit.label": "At most",
	"schema.limit.option": "{{count}} items",
	"schema.check.action": "Check",
	"schema.check.again": "Check again",
	"schema.check.idle": "Check how many translations are missing in this selection.",
	"schema.check.failed": "The check did not finish. Check again, or start a run anyway.",
	"schema.check.stale": "This result is out of date. Check again to see the current number.",
	"schema.run_limit": "One run translates at most {{limit}} items.",
	"start.confirm.schema.title": "Translate this schema with AI?",
	"start.confirm.admin.title": "Translate the missing texts with AI?",
	"start.confirm.background": "The translation runs as a background task and takes a few minutes.",
	"start.confirm.schema.scope": "It covers the selected kinds in every enabled target language, at most {{limit}} items.",
	"start.confirm.admin.scope.one": "This run covers {{count}} missing text in this filter.",
	"start.confirm.admin.scope.other": "This run covers {{count}} missing texts in this filter.",
	"start.confirm.admin.scope.capped": "This run covers {{limit}} of the {{total}} missing texts in this filter. Start another run for the rest.",
	"start.confirm.admin.scope.unknown": "This run covers the missing texts in this filter, up to {{limit}} per run.",
	"start.confirm.result": "The result is suggestions for you to review. Nothing is saved automatically, and you can leave this page while it runs.",
	"start.confirm.start": "Start translation",
	"schema.conflict.body": "An AI translation is already running for this schema. Wait for it to finish, then start again.",
	"schema.run.queued.title": "Translation queued",
	"schema.run.queued.body": "The run starts shortly. You can leave this page.",
	"schema.run.running.title": "Translation running",
	"schema.run.running.body": "{{processed}} of {{total}} items processed. You can leave this page; the run continues.",
	"schema.run.finished.title": "Last run finished",
	"schema.run.finished.body": "{{generated}} suggestions created, {{skipped}} items skipped. Choose Review suggestions to check and apply them.",
	"schema.run.partial.title": "Last run partly finished",
	"schema.run.partial.body": "{{generated}} suggestions created; {{failed}} items could not be translated. Review the created suggestions, then start again to retry the rest.",
	"schema.run.provider_stop.title": "Last run stopped",
	"schema.run.provider_stop.body": "The AI service was unavailable after {{processed}} of {{total}} items. {{generated}} suggestions created before that are kept. Try again later.",
	"schema.run.cancelled.title": "Last run cancelled",
	"schema.run.cancelled.body": "Cancelled after {{processed}} of {{total}} items. {{generated}} suggestions created before cancelling are kept.",
	"schema.run.failed.title": "Last run failed",
	"schema.run.failed.body": "The run stopped unexpectedly. Suggestions created before that are kept. Open the task details for the log, or start again.",
	"run.started": "Started {{datetime}}",
	"run.task_link": "Open task details",
	"run.waiting_worker.title": "Waiting for a worker",
	"run.waiting_worker.body": "The run has not started after 2 minutes. It starts as soon as a worker is free, and nothing is lost while it waits. If it keeps waiting, ask an administrator to check the worker.",
	"run.stalled.title": "No progress for over 2 minutes",
	"run.stalled.body": "The AI service may be slow, or the worker may have stopped. Suggestions created so far are kept. If nothing changes, ask an administrator to check the task.",
	"run.dismiss": "Hide this result",
	"styles.refused.section": "The AI translation section could not be styled, so it is not shown. Manual translation still works.",
	"error.try_again": "Try again",
	"error.timeout.title": "AI service unavailable",
	"error.timeout.body": "The AI service could not be reached or did not answer in time. Nothing was changed. Try again in a moment.",
	"error.unreachable.title": "AI service unavailable",
	"error.unreachable.body": "The AI service could not be reached or did not answer in time. Nothing was changed. Try again in a moment.",
	"error.rate_limited.title": "AI service unavailable",
	"error.rate_limited.body": "The AI service could not be reached or did not answer in time. Nothing was changed. Try again in a moment.",
	"error.not_configured.title": "AI translation is unavailable",
	"error.not_configured.body": "AI translation is not set up correctly. Ask an administrator to check the AI configuration. Manual translation still works.",
	"error.permission.title": "Permission required",
	"error.permission.body": "You no longer have permission for this AI translation. Manual translation still works. Ask an administrator for access.",
	"error.input_rejected.title": "AI translation failed",
	"error.input_rejected.body": "The request stopped unexpectedly. Nothing was changed. Try again.",
	"error.invalid_result.title": "AI translation failed",
	"error.invalid_result.body": "The request stopped unexpectedly. Nothing was changed. Try again.",
	"error.unexpected.title": "AI translation failed",
	"error.unexpected.body": "The request stopped unexpectedly. Nothing was changed. Try again.",
	"styles.refused": "The AI translation action could not be styled, so it is not shown. Manual translation still works.",
	"admin.action": "Translate with AI",
	"admin.limit.label": "At most",
	"admin.limit.option": "{{count}} texts",
	"admin.eligible.one": "{{count}} missing text in this filter can be translated. One run covers up to {{limit}}.",
	"admin.eligible.other": "{{count}} missing texts in this filter can be translated. One run covers up to {{limit}}.",
	"admin.nothing_missing": "No missing translations in this filter.",
	"admin.missing_not_eligible": "The missing texts in this filter can't be translated with AI. They are technical strings, already have an open suggestion, or were discarded before. Translate them manually.",
	"admin.review.one": "Review {{count}} suggestion",
	"admin.review.other": "Review {{count}} suggestions",
	"admin.review.heading.one": "{{count}} suggestion to review for {{language}}",
	"admin.review.heading.other": "{{count}} suggestions to review for {{language}}",
	"admin.review.showing": "Showing {{shown}} of {{total}} suggestions. Apply or discard these to see the rest.",
	"admin.review.instruction": "Edit suggestions as needed, then choose Apply translations. Pressing Enter does not save a suggestion.",
	"admin.review.discard_help": "Discarded suggestions are not proposed again.",
	"admin.review.back": "Back to all texts",
	"admin.review.discard": "Discard suggestion",
	"admin.review.readonly": "You can review these suggestions. Saving or discarding them requires permission to edit translations.",
	"admin.apply": "Apply translations",
	"admin.apply_result.one": "{{written}} translation saved.",
	"admin.apply_result.other": "{{written}} translations saved.",
	"admin.apply_skipped": "{{skipped}} skipped because the text was filled in the meantime.",
	"admin.apply_invalid": "{{invalid}} not saved; see the marked rows.",
	"admin.skipped_label": "Skipped keys",
	"admin.apply_rejected.title": "Translations not saved",
	"admin.apply_rejected.body": "The suggestions could not be saved. Nothing was changed. Try again.",
	"admin.apply_unknown.title": "Result unknown",
	"admin.apply_unknown.body": "The response was interrupted, so some translations may already be saved. Refetch the suggestions before applying again.",
	"admin.apply_unknown.reconcile": "Refetch suggestions",
	"admin.discard_failed": "The suggestion was not discarded. Try again.",
	"admin.row_invalid": "This suggestion was not saved. Edit or discard it.",
	"admin.conflict.body": "An AI translation for {{language}} is already in progress. Wait for it to finish, then start the next block.",
	"admin.run.queued.title": "Translation queued",
	"admin.run.queued.body": "The run starts shortly. You can change the filter or leave this page; the run continues.",
	"admin.run.running.title": "Translating {{language}}",
	"admin.run.running.body": "{{processed}} of {{total}} texts processed. You can change the filter or leave this page; the run continues.",
	"admin.run.finished.title": "Last run finished",
	"admin.run.finished.body": "{{generated}} suggestions created, {{skipped}} texts skipped. Review them before they are saved.",
	"admin.run.partial.title": "Last run partly finished",
	"admin.run.partial.body": "{{generated}} suggestions created; {{failed}} texts could not be translated. Start again to retry the rest.",
	"admin.run.provider_stop.title": "Last run stopped",
	"admin.run.provider_stop.body": "The AI service was unavailable after {{processed}} of {{total}} texts. {{generated}} suggestions created before that are kept. Try again later.",
	"admin.run.cancelled.title": "Last run cancelled",
	"admin.run.cancelled.body": "Cancelled after {{processed}} of {{total}} texts. {{generated}} suggestions created before cancelling are kept.",
	"admin.run.failed.title": "Last run failed",
	"admin.run.failed.body": "The run stopped unexpectedly. Suggestions created before that are kept. Open the task details for the log, or start again.",
	"review.title": "Suggestions to review",
	"review.dialog_title": "Review suggestions",
	"review.dialog_hint": "Edit a suggestion if needed, then apply it. Nothing is saved before that.",
	"review.column.source": "Original",
	"review.column.target": "Suggestion",
	"review.close": "Close",
	"review.close_label": "Close review",
	"review.loading": "Loading suggestions…",
	"review.load_error.title": "Suggestions could not be loaded",
	"review.load_error.body": "Nothing was changed. Try again, or close this window and open it later.",
	"review.empty.title": "Nothing left to review",
	"review.empty.body": "Every suggestion in this schema is applied or discarded. Start a new run to get more.",
	"review.edited": "Edited",
	"review.no_permission": "You can view this suggestion but not apply or discard it.",
	"review.discard_failed": "The suggestion was not discarded. Try again.",
	"review.dirty.title": "Close without applying?",
	"review.dirty.body.one": "You edited {{count}} suggestion that is not applied yet. If you close now, the edit is lost. The suggestion stays open for review.",
	"review.dirty.body.other": "You edited {{count}} suggestions that are not applied yet. If you close now, the edits are lost. The suggestions stay open for review.",
	"review.dirty.confirm": "Close and lose edits",
	"review.dirty.cancel": "Keep reviewing",
	"review.apply": "Apply",
	"review.apply_all": "Apply all {{count}}",
	"review.discard": "Discard suggestion",
	"review.object": "Object",
	"review.value_label": "Translation ({{language}})",
	"review.outcome": "{{written}} saved, {{skipped}} skipped because a translation already exists, {{failed}} not saved.",
	"review.more": "More suggestions are waiting. They appear in this list as you apply or discard these.",
	"review.type.object_type": "ObjectType",
	"review.type.object_type_attribute": "Attribute",
	"review.type.select_option": "Select option",
	"review.type.object_value": "Value",
	"review.type.status": "Status",
	"review.type.reference_type": "Reference type",
	"schema.run.reviewed.body": "{{generated}} suggestions created. All of them have been reviewed.",
	"error.conflict.title": "AI translation cannot start",
	"error.conflict.body": "The run was refused. If the plugin was just updated, an administrator has to restart the worker first. Nothing was changed."
}, D = {
	"panel.action": "Mit KI übersetzen",
	"panel.pending": "Vorschläge werden erstellt…",
	"panel.nothing_eligible": "Alle Zielfelder sind befüllt oder bearbeitet. Es gibt nichts vorzuschlagen.",
	"panel.prerequisite": "Aktivieren Sie mindestens zwei Sprachen für dieses Schema, um Status und Referenztypen zu übersetzen.",
	"panel.conflict": "Für diesen Eintrag oder sein Schema werden bereits Vorschläge erstellt. Versuchen Sie es erneut, sobald das abgeschlossen ist.",
	"schema.heading": "KI-Übersetzung",
	"schema.tab": "KI-Übersetzung",
	"schema.intro": "Schlägt fehlende Übersetzungen für die unten gewählten Arten (ObjectTypes, Attribute, Auswahloptionen, Objektwerte, Status und Referenztypen) in allen aktivierten Zielsprachen vor. Sie prüfen jeden Vorschlag, bevor er gespeichert wird; es wird nichts automatisch gespeichert.",
	"schema.kinds.legend": "Übersetzen",
	"schema.kinds.object_type": "ObjectTypes",
	"schema.kinds.object_type_attribute": "Attribute",
	"schema.kinds.select_option": "Auswahloptionen",
	"schema.kinds.object_value": "Objektwerte",
	"schema.kinds.status": "Status",
	"schema.kinds.reference_type": "Referenztypen",
	"schema.kinds.none_selected": "Wählen Sie mindestens eine Art aus, um zu prüfen oder einen Lauf zu starten.",
	"schema.missing.loading": "Fehlende Übersetzungen werden gezählt…",
	"schema.missing.one": "{{count}} fehlende Übersetzung in dieser Auswahl.",
	"schema.missing.other": "{{count}} fehlende Übersetzungen in dieser Auswahl.",
	"schema.missing.none": "Keine fehlenden Übersetzungen in dieser Auswahl.",
	"schema.missing.waiting.one": "{{count}} davon hat bereits einen Vorschlag zur Prüfung.",
	"schema.missing.waiting.other": "{{count}} davon haben bereits einen Vorschlag zur Prüfung.",
	"schema.missing.all_waiting": "Für jede fehlende Übersetzung in dieser Auswahl liegt bereits ein Vorschlag zur Prüfung vor.",
	"schema.missing.at_least": "Mindestens {{count}} fehlende Übersetzungen in dieser Auswahl. Die Prüfung hat bei {{limit}} Einträgen mit fehlender Übersetzung aufgehört.",
	"schema.open_count.one": "{{count}} Vorschlag wartet in diesem Schema auf Prüfung.",
	"schema.open_count.other": "{{count}} Vorschläge warten in diesem Schema auf Prüfung.",
	"schema.review.open": "Vorschläge prüfen",
	"schema.empty.title": "Noch keine KI-Übersetzung ausgeführt",
	"schema.empty.body": "Starten Sie einen Lauf, um Vorschläge für fehlende Übersetzungen zu erhalten. Sie prüfen und übernehmen sie, bevor etwas gespeichert wird.",
	"schema.start": "Schema mit KI übersetzen",
	"schema.prerequisite": "Aktivieren Sie mindestens eine Zielsprache für dieses Schema, um Übersetzungen anzufordern.",
	"schema.limit.label": "Höchstens",
	"schema.limit.option": "{{count}} Einträge",
	"schema.check.action": "Prüfen",
	"schema.check.again": "Erneut prüfen",
	"schema.check.idle": "Prüfen Sie, wie viele Übersetzungen in dieser Auswahl fehlen.",
	"schema.check.failed": "Die Prüfung wurde nicht abgeschlossen. Prüfen Sie erneut oder starten Sie trotzdem einen Lauf.",
	"schema.check.stale": "Dieses Ergebnis ist veraltet. Prüfen Sie erneut, um die aktuelle Zahl zu sehen.",
	"schema.run_limit": "Ein Lauf übersetzt höchstens {{limit}} Einträge.",
	"start.confirm.schema.title": "Dieses Schema mit KI übersetzen?",
	"start.confirm.admin.title": "Fehlende Texte mit KI übersetzen?",
	"start.confirm.background": "Die Übersetzung läuft als Hintergrundaufgabe und dauert einige Minuten.",
	"start.confirm.schema.scope": "Sie umfasst die gewählten Arten in allen aktivierten Zielsprachen, höchstens {{limit}} Einträge.",
	"start.confirm.admin.scope.one": "Dieser Lauf umfasst {{count}} fehlenden Text in diesem Filter.",
	"start.confirm.admin.scope.other": "Dieser Lauf umfasst {{count}} fehlende Texte in diesem Filter.",
	"start.confirm.admin.scope.capped": "Dieser Lauf umfasst {{limit}} der {{total}} fehlenden Texte in diesem Filter. Für den Rest starten Sie danach einen weiteren Lauf.",
	"start.confirm.admin.scope.unknown": "Dieser Lauf umfasst die fehlenden Texte in diesem Filter, bis zu {{limit}} pro Lauf.",
	"start.confirm.result": "Das Ergebnis sind Vorschläge, die Sie prüfen. Es wird nichts automatisch gespeichert, und Sie können die Seite während des Laufs verlassen.",
	"start.confirm.start": "Übersetzung starten",
	"schema.conflict.body": "Für dieses Schema läuft bereits eine KI-Übersetzung. Warten Sie, bis sie abgeschlossen ist, und starten Sie dann erneut.",
	"schema.run.queued.title": "Übersetzung eingereiht",
	"schema.run.queued.body": "Der Lauf beginnt in Kürze. Sie können diese Seite verlassen.",
	"schema.run.running.title": "Übersetzung läuft",
	"schema.run.running.body": "{{processed}} von {{total}} Einträgen verarbeitet. Sie können diese Seite verlassen; der Lauf wird fortgesetzt.",
	"schema.run.finished.title": "Letzter Lauf abgeschlossen",
	"schema.run.finished.body": "{{generated}} Vorschläge erstellt, {{skipped}} Einträge übersprungen. Wählen Sie „Vorschläge prüfen“, um sie zu prüfen und zu übernehmen.",
	"schema.run.partial.title": "Letzter Lauf teilweise abgeschlossen",
	"schema.run.partial.body": "{{generated}} Vorschläge erstellt; {{failed}} Einträge konnten nicht übersetzt werden. Prüfen Sie die erstellten Vorschläge und starten Sie danach erneut, um den Rest zu versuchen.",
	"schema.run.provider_stop.title": "Letzter Lauf vorzeitig beendet",
	"schema.run.provider_stop.body": "Der KI-Dienst war nach {{processed}} von {{total}} Einträgen nicht verfügbar. {{generated}} zuvor erstellte Vorschläge bleiben erhalten. Versuchen Sie es später erneut.",
	"schema.run.cancelled.title": "Letzter Lauf abgebrochen",
	"schema.run.cancelled.body": "Nach {{processed}} von {{total}} Einträgen abgebrochen. {{generated}} zuvor erstellte Vorschläge bleiben erhalten.",
	"schema.run.failed.title": "Letzter Lauf fehlgeschlagen",
	"schema.run.failed.body": "Der Lauf wurde unerwartet beendet. Zuvor erstellte Vorschläge bleiben erhalten. Öffnen Sie die Aufgabendetails für das Protokoll oder starten Sie erneut.",
	"run.started": "Gestartet {{datetime}}",
	"run.task_link": "Aufgabendetails öffnen",
	"run.waiting_worker.title": "Wartet auf einen Worker",
	"run.waiting_worker.body": "Der Lauf hat nach 2 Minuten noch nicht begonnen. Er startet, sobald ein Worker frei ist; bis dahin geht nichts verloren. Wartet er weiter, bitten Sie einen Administrator, den Worker zu prüfen.",
	"run.stalled.title": "Seit über 2 Minuten kein Fortschritt",
	"run.stalled.body": "Der KI-Dienst antwortet vielleicht langsam, oder der Worker wurde angehalten. Bereits erstellte Vorschläge bleiben erhalten. Ändert sich nichts, bitten Sie einen Administrator, die Aufgabe zu prüfen.",
	"run.dismiss": "Dieses Ergebnis ausblenden",
	"styles.refused.section": "Der KI-Übersetzungsbereich konnte nicht gestaltet werden und wird daher nicht angezeigt. Die manuelle Übersetzung funktioniert weiterhin.",
	"error.try_again": "Erneut versuchen",
	"error.timeout.title": "KI-Dienst nicht verfügbar",
	"error.timeout.body": "Der KI-Dienst war nicht erreichbar oder hat nicht rechtzeitig geantwortet. Es wurde nichts geändert. Versuchen Sie es gleich erneut.",
	"error.unreachable.title": "KI-Dienst nicht verfügbar",
	"error.unreachable.body": "Der KI-Dienst war nicht erreichbar oder hat nicht rechtzeitig geantwortet. Es wurde nichts geändert. Versuchen Sie es gleich erneut.",
	"error.rate_limited.title": "KI-Dienst nicht verfügbar",
	"error.rate_limited.body": "Der KI-Dienst war nicht erreichbar oder hat nicht rechtzeitig geantwortet. Es wurde nichts geändert. Versuchen Sie es gleich erneut.",
	"error.not_configured.title": "KI-Übersetzung nicht verfügbar",
	"error.not_configured.body": "Die KI-Übersetzung ist nicht korrekt eingerichtet. Bitten Sie einen Administrator, die KI-Konfiguration zu prüfen. Die manuelle Übersetzung funktioniert weiterhin.",
	"error.permission.title": "Berechtigung erforderlich",
	"error.permission.body": "Sie haben keine Berechtigung mehr für diese KI-Übersetzung. Die manuelle Übersetzung funktioniert weiterhin. Bitten Sie einen Administrator um Zugriff.",
	"error.input_rejected.title": "KI-Übersetzung fehlgeschlagen",
	"error.input_rejected.body": "Die Anfrage wurde unerwartet abgebrochen. Es wurde nichts geändert. Versuchen Sie es erneut.",
	"error.invalid_result.title": "KI-Übersetzung fehlgeschlagen",
	"error.invalid_result.body": "Die Anfrage wurde unerwartet abgebrochen. Es wurde nichts geändert. Versuchen Sie es erneut.",
	"error.unexpected.title": "KI-Übersetzung fehlgeschlagen",
	"error.unexpected.body": "Die Anfrage wurde unerwartet abgebrochen. Es wurde nichts geändert. Versuchen Sie es erneut.",
	"styles.refused": "Die KI-Übersetzungsaktion konnte nicht gestaltet werden und wird daher nicht angezeigt. Die manuelle Übersetzung funktioniert weiterhin.",
	"admin.action": "Mit KI übersetzen",
	"admin.limit.label": "Höchstens",
	"admin.limit.option": "{{count}} Texte",
	"admin.eligible.one": "{{count}} fehlender Text in diesem Filter kann übersetzt werden. Ein Lauf umfasst höchstens {{limit}}.",
	"admin.eligible.other": "{{count}} fehlende Texte in diesem Filter können übersetzt werden. Ein Lauf umfasst höchstens {{limit}}.",
	"admin.nothing_missing": "Keine fehlenden Übersetzungen in diesem Filter.",
	"admin.missing_not_eligible": "Die fehlenden Texte in diesem Filter können nicht mit KI übersetzt werden. Es sind technische Zeichenketten, sie haben bereits einen offenen Vorschlag oder wurden zuvor verworfen. Übersetzen Sie sie manuell.",
	"admin.review.one": "{{count}} Vorschlag prüfen",
	"admin.review.other": "{{count}} Vorschläge prüfen",
	"admin.review.heading.one": "{{count}} Vorschlag für {{language}} zu prüfen",
	"admin.review.heading.other": "{{count}} Vorschläge für {{language}} zu prüfen",
	"admin.review.showing": "{{shown}} von {{total}} Vorschlägen werden angezeigt. Übernehmen oder verwerfen Sie diese, um die übrigen zu sehen.",
	"admin.review.instruction": "Bearbeiten Sie die Vorschläge bei Bedarf und wählen Sie dann „Übersetzungen übernehmen“. Die Eingabetaste speichert keinen Vorschlag.",
	"admin.review.discard_help": "Verworfene Vorschläge werden nicht erneut vorgeschlagen.",
	"admin.review.back": "Zurück zu allen Texten",
	"admin.review.discard": "Vorschlag verwerfen",
	"admin.review.readonly": "Sie können diese Vorschläge prüfen. Zum Übernehmen oder Verwerfen ist eine Berechtigung zum Bearbeiten von Übersetzungen erforderlich.",
	"admin.apply": "Übersetzungen übernehmen",
	"admin.apply_result.one": "{{written}} Übersetzung gespeichert.",
	"admin.apply_result.other": "{{written}} Übersetzungen gespeichert.",
	"admin.apply_skipped": "{{skipped}} übersprungen, weil der Text inzwischen befüllt wurde.",
	"admin.apply_invalid": "{{invalid}} nicht gespeichert; siehe markierte Zeilen.",
	"admin.skipped_label": "Übersprungene Schlüssel",
	"admin.apply_rejected.title": "Übersetzungen nicht gespeichert",
	"admin.apply_rejected.body": "Die Vorschläge konnten nicht gespeichert werden. Es wurde nichts geändert. Versuchen Sie es erneut.",
	"admin.apply_unknown.title": "Ergebnis unbekannt",
	"admin.apply_unknown.body": "Die Antwort wurde unterbrochen, daher sind manche Übersetzungen eventuell schon gespeichert. Laden Sie die Vorschläge neu, bevor Sie erneut übernehmen.",
	"admin.apply_unknown.reconcile": "Vorschläge neu laden",
	"admin.discard_failed": "Der Vorschlag wurde nicht verworfen. Versuchen Sie es erneut.",
	"admin.row_invalid": "Dieser Vorschlag wurde nicht gespeichert. Bearbeiten oder verwerfen Sie ihn.",
	"admin.conflict.body": "Für {{language}} läuft bereits eine KI-Übersetzung. Warten Sie, bis sie abgeschlossen ist, und starten Sie dann den nächsten Block.",
	"admin.run.queued.title": "Übersetzung eingereiht",
	"admin.run.queued.body": "Der Lauf beginnt in Kürze. Sie können den Filter ändern oder diese Seite verlassen; der Lauf wird fortgesetzt.",
	"admin.run.running.title": "{{language}} wird übersetzt",
	"admin.run.running.body": "{{processed}} von {{total}} Texten verarbeitet. Sie können den Filter ändern oder diese Seite verlassen; der Lauf wird fortgesetzt.",
	"admin.run.finished.title": "Letzter Lauf abgeschlossen",
	"admin.run.finished.body": "{{generated}} Vorschläge erstellt, {{skipped}} Texte übersprungen. Prüfen Sie sie, bevor sie gespeichert werden.",
	"admin.run.partial.title": "Letzter Lauf teilweise abgeschlossen",
	"admin.run.partial.body": "{{generated}} Vorschläge erstellt; {{failed}} Texte konnten nicht übersetzt werden. Starten Sie erneut, um den Rest zu versuchen.",
	"admin.run.provider_stop.title": "Letzter Lauf vorzeitig beendet",
	"admin.run.provider_stop.body": "Der KI-Dienst war nach {{processed}} von {{total}} Texten nicht verfügbar. {{generated}} zuvor erstellte Vorschläge bleiben erhalten. Versuchen Sie es später erneut.",
	"admin.run.cancelled.title": "Letzter Lauf abgebrochen",
	"admin.run.cancelled.body": "Nach {{processed}} von {{total}} Texten abgebrochen. {{generated}} zuvor erstellte Vorschläge bleiben erhalten.",
	"admin.run.failed.title": "Letzter Lauf fehlgeschlagen",
	"admin.run.failed.body": "Der Lauf wurde unerwartet beendet. Zuvor erstellte Vorschläge bleiben erhalten. Öffnen Sie die Aufgabendetails für das Protokoll oder starten Sie erneut.",
	"review.title": "Vorschläge zur Prüfung",
	"review.dialog_title": "Vorschläge prüfen",
	"review.dialog_hint": "Passen Sie einen Vorschlag bei Bedarf an und übernehmen Sie ihn dann. Vorher wird nichts gespeichert.",
	"review.column.source": "Original",
	"review.column.target": "Vorschlag",
	"review.close": "Schließen",
	"review.close_label": "Prüfung schließen",
	"review.loading": "Vorschläge werden geladen…",
	"review.load_error.title": "Vorschläge konnten nicht geladen werden",
	"review.load_error.body": "Es wurde nichts geändert. Versuchen Sie es erneut, oder schließen Sie dieses Fenster und öffnen Sie es später wieder.",
	"review.empty.title": "Nichts mehr zu prüfen",
	"review.empty.body": "Alle Vorschläge in diesem Schema sind übernommen oder verworfen. Starten Sie einen neuen Lauf, um weitere zu erhalten.",
	"review.edited": "Bearbeitet",
	"review.no_permission": "Sie können diesen Vorschlag ansehen, aber nicht übernehmen oder verwerfen.",
	"review.discard_failed": "Der Vorschlag wurde nicht verworfen. Versuchen Sie es erneut.",
	"review.dirty.title": "Schließen, ohne zu übernehmen?",
	"review.dirty.body.one": "Sie haben {{count}} Vorschlag bearbeitet, der noch nicht übernommen ist. Wenn Sie jetzt schließen, geht die Änderung verloren. Der Vorschlag bleibt zur Prüfung offen.",
	"review.dirty.body.other": "Sie haben {{count}} Vorschläge bearbeitet, die noch nicht übernommen sind. Wenn Sie jetzt schließen, gehen die Änderungen verloren. Die Vorschläge bleiben zur Prüfung offen.",
	"review.dirty.confirm": "Schließen und Änderungen verwerfen",
	"review.dirty.cancel": "Weiter prüfen",
	"review.apply": "Übernehmen",
	"review.apply_all": "Alle {{count}} übernehmen",
	"review.discard": "Vorschlag verwerfen",
	"review.object": "Objekt",
	"review.value_label": "Übersetzung ({{language}})",
	"review.outcome": "{{written}} gespeichert, {{skipped}} übersprungen, weil schon eine Übersetzung existiert, {{failed}} nicht gespeichert.",
	"review.more": "Weitere Vorschläge warten. Sie erscheinen in dieser Liste, sobald Sie diese übernehmen oder verwerfen.",
	"review.type.object_type": "ObjectType",
	"review.type.object_type_attribute": "Attribut",
	"review.type.select_option": "Auswahloption",
	"review.type.object_value": "Wert",
	"review.type.status": "Status",
	"review.type.reference_type": "Referenztyp",
	"schema.run.reviewed.body": "{{generated}} Vorschläge erstellt. Alle wurden geprüft.",
	"error.conflict.title": "KI-Übersetzung kann nicht starten",
	"error.conflict.body": "Der Lauf wurde abgelehnt. Wurde das Plugin gerade aktualisiert, muss ein Administrator zuerst den Worker neu starten. Es wurde nichts geändert."
}, O = {
	"panel.action": "Traducir con IA",
	"panel.pending": "Preparando sugerencias…",
	"panel.nothing_eligible": "Todos los campos de destino están rellenados o editados. No hay nada que sugerir.",
	"panel.prerequisite": "Active al menos dos idiomas para este esquema para traducir estados y tipos de referencia.",
	"panel.conflict": "Ya se están preparando sugerencias para este elemento o su esquema. Vuelva a intentarlo cuando termine.",
	"schema.heading": "Traducción con IA",
	"schema.tab": "Traducción con IA",
	"schema.intro": "Sugiere traducciones que faltan para los tipos que seleccione abajo (ObjectTypes, atributos, opciones de selección, valores de objeto, estados y tipos de referencia) en todos los idiomas de destino activados. Usted revisa cada sugerencia antes de guardarla; no se guarda nada automáticamente.",
	"schema.kinds.legend": "Traducir",
	"schema.kinds.object_type": "ObjectTypes",
	"schema.kinds.object_type_attribute": "Atributos",
	"schema.kinds.select_option": "Opciones de selección",
	"schema.kinds.object_value": "Valores de objeto",
	"schema.kinds.status": "Estados",
	"schema.kinds.reference_type": "Tipos de referencia",
	"schema.kinds.none_selected": "Seleccione al menos un tipo para comprobar o iniciar una ejecución.",
	"schema.missing.loading": "Contando traducciones que faltan…",
	"schema.missing.one": "{{count}} traducción que falta en esta selección.",
	"schema.missing.other": "{{count}} traducciones que faltan en esta selección.",
	"schema.missing.none": "No faltan traducciones en esta selección.",
	"schema.missing.waiting.one": "{{count}} de ellas ya tiene una sugerencia pendiente de revisión.",
	"schema.missing.waiting.other": "{{count}} de ellas ya tienen una sugerencia pendiente de revisión.",
	"schema.missing.all_waiting": "Todas las traducciones que faltan en esta selección ya tienen una sugerencia pendiente de revisión.",
	"schema.missing.at_least": "Al menos {{count}} traducciones faltantes en esta selección. La comprobación se detuvo al llegar a {{limit}} elementos que necesitan una traducción.",
	"schema.open_count.one": "{{count}} sugerencia espera revisión en este esquema.",
	"schema.open_count.other": "{{count}} sugerencias esperan revisión en este esquema.",
	"schema.review.open": "Revisar sugerencias",
	"schema.empty.title": "Aún no se ha ejecutado ninguna traducción con IA",
	"schema.empty.body": "Inicie una ejecución para obtener sugerencias de traducciones que faltan. Usted las revisa y las aplica antes de que se guarde nada.",
	"schema.start": "Traducir esquema con IA",
	"schema.prerequisite": "Active al menos un idioma de destino para este esquema para solicitar traducciones.",
	"schema.limit.label": "Como máximo",
	"schema.limit.option": "{{count}} elementos",
	"schema.check.action": "Comprobar",
	"schema.check.again": "Volver a comprobar",
	"schema.check.idle": "Compruebe cuántas traducciones faltan en esta selección.",
	"schema.check.failed": "La comprobación no se completó. Vuelva a comprobar o inicie una ejecución de todos modos.",
	"schema.check.stale": "Este resultado está desactualizado. Vuelva a comprobar para ver el número actual.",
	"schema.run_limit": "Una ejecución traduce como máximo {{limit}} elementos.",
	"start.confirm.schema.title": "¿Traducir este esquema con IA?",
	"start.confirm.admin.title": "¿Traducir los textos que faltan con IA?",
	"start.confirm.background": "La traducción se ejecuta como tarea en segundo plano y tarda unos minutos.",
	"start.confirm.schema.scope": "Abarca los tipos seleccionados en todos los idiomas de destino activados, como máximo {{limit}} elementos.",
	"start.confirm.admin.scope.one": "Esta ejecución abarca {{count}} texto que falta en este filtro.",
	"start.confirm.admin.scope.other": "Esta ejecución abarca {{count}} textos que faltan en este filtro.",
	"start.confirm.admin.scope.capped": "Esta ejecución abarca {{limit}} de los {{total}} textos que faltan en este filtro. Inicie otra ejecución para el resto.",
	"start.confirm.admin.scope.unknown": "Esta ejecución abarca los textos que faltan en este filtro, hasta {{limit}} por ejecución.",
	"start.confirm.result": "El resultado son sugerencias para que usted las revise. No se guarda nada automáticamente y puede salir de esta página mientras se ejecuta.",
	"start.confirm.start": "Iniciar traducción",
	"schema.conflict.body": "Ya se está ejecutando una traducción con IA para este esquema. Espere a que termine y vuelva a iniciarla.",
	"schema.run.queued.title": "Traducción en cola",
	"schema.run.queued.body": "La ejecución comenzará en breve. Puede salir de esta página.",
	"schema.run.running.title": "Traducción en curso",
	"schema.run.running.body": "{{processed}} de {{total}} elementos procesados. Puede salir de esta página; la ejecución continúa.",
	"schema.run.finished.title": "Última ejecución completada",
	"schema.run.finished.body": "{{generated}} sugerencias creadas, {{skipped}} elementos omitidos. Elija «Revisar sugerencias» para revisarlas y aplicarlas.",
	"schema.run.partial.title": "Última ejecución completada parcialmente",
	"schema.run.partial.body": "{{generated}} sugerencias creadas; {{failed}} elementos no se pudieron traducir. Revise las sugerencias creadas y luego inicie de nuevo para reintentar el resto.",
	"schema.run.provider_stop.title": "Última ejecución detenida",
	"schema.run.provider_stop.body": "El servicio de IA no estuvo disponible tras {{processed}} de {{total}} elementos. Las {{generated}} sugerencias creadas antes se conservan. Vuelva a intentarlo más tarde.",
	"schema.run.cancelled.title": "Última ejecución cancelada",
	"schema.run.cancelled.body": "Cancelada tras {{processed}} de {{total}} elementos. Las {{generated}} sugerencias creadas antes de cancelar se conservan.",
	"schema.run.failed.title": "Última ejecución fallida",
	"schema.run.failed.body": "La ejecución se detuvo inesperadamente. Las sugerencias creadas antes se conservan. Abra los detalles de la tarea para ver el registro o inicie de nuevo.",
	"run.started": "Iniciada {{datetime}}",
	"run.task_link": "Abrir detalles de la tarea",
	"run.waiting_worker.title": "Esperando a un worker",
	"run.waiting_worker.body": "La ejecución no ha comenzado tras 2 minutos. Comenzará en cuanto haya un worker libre y no se pierde nada mientras espera. Si sigue esperando, pida a un administrador que revise el worker.",
	"run.stalled.title": "Sin progreso desde hace más de 2 minutos",
	"run.stalled.body": "Puede que el servicio de IA responda con lentitud o que el worker se haya detenido. Las sugerencias creadas hasta ahora se conservan. Si nada cambia, pida a un administrador que revise la tarea.",
	"run.dismiss": "Ocultar este resultado",
	"styles.refused.section": "No se pudo aplicar el estilo a la sección de traducción con IA, por lo que no se muestra. La traducción manual sigue funcionando.",
	"error.try_again": "Reintentar",
	"error.timeout.title": "Servicio de IA no disponible",
	"error.timeout.body": "No se pudo contactar con el servicio de IA o no respondió a tiempo. No se cambió nada. Vuelva a intentarlo en un momento.",
	"error.unreachable.title": "Servicio de IA no disponible",
	"error.unreachable.body": "No se pudo contactar con el servicio de IA o no respondió a tiempo. No se cambió nada. Vuelva a intentarlo en un momento.",
	"error.rate_limited.title": "Servicio de IA no disponible",
	"error.rate_limited.body": "No se pudo contactar con el servicio de IA o no respondió a tiempo. No se cambió nada. Vuelva a intentarlo en un momento.",
	"error.not_configured.title": "La traducción con IA no está disponible",
	"error.not_configured.body": "La traducción con IA no está configurada correctamente. Pida a un administrador que revise la configuración de IA. La traducción manual sigue funcionando.",
	"error.permission.title": "Se requiere permiso",
	"error.permission.body": "Ya no tiene permiso para esta traducción con IA. La traducción manual sigue funcionando. Pida acceso a un administrador.",
	"error.input_rejected.title": "La traducción con IA falló",
	"error.input_rejected.body": "La solicitud se detuvo inesperadamente. No se cambió nada. Vuelva a intentarlo.",
	"error.invalid_result.title": "La traducción con IA falló",
	"error.invalid_result.body": "La solicitud se detuvo inesperadamente. No se cambió nada. Vuelva a intentarlo.",
	"error.unexpected.title": "La traducción con IA falló",
	"error.unexpected.body": "La solicitud se detuvo inesperadamente. No se cambió nada. Vuelva a intentarlo.",
	"styles.refused": "No se pudo aplicar el estilo a la acción de traducción con IA, por lo que no se muestra. La traducción manual sigue funcionando.",
	"admin.action": "Traducir con IA",
	"admin.limit.label": "Como máximo",
	"admin.limit.option": "{{count}} textos",
	"admin.eligible.one": "{{count}} texto faltante en este filtro se puede traducir. Una ejecución cubre hasta {{limit}}.",
	"admin.eligible.other": "{{count}} textos faltantes en este filtro se pueden traducir. Una ejecución cubre hasta {{limit}}.",
	"admin.nothing_missing": "No hay traducciones faltantes en este filtro.",
	"admin.missing_not_eligible": "Los textos faltantes de este filtro no se pueden traducir con IA. Son cadenas técnicas, ya tienen una sugerencia abierta o se descartaron antes. Tradúzcalos manualmente.",
	"admin.review.one": "Revisar {{count}} sugerencia",
	"admin.review.other": "Revisar {{count}} sugerencias",
	"admin.review.heading.one": "{{count}} sugerencia para revisar en {{language}}",
	"admin.review.heading.other": "{{count}} sugerencias para revisar en {{language}}",
	"admin.review.showing": "Mostrando {{shown}} de {{total}} sugerencias. Aplique o descarte estas para ver el resto.",
	"admin.review.instruction": "Edite las sugerencias según sea necesario y luego elija Aplicar traducciones. Pulsar Intro no guarda una sugerencia.",
	"admin.review.discard_help": "Las sugerencias descartadas no se vuelven a proponer.",
	"admin.review.back": "Volver a todos los textos",
	"admin.review.discard": "Descartar sugerencia",
	"admin.review.readonly": "Puede revisar estas sugerencias. Guardarlas o descartarlas requiere permiso para editar traducciones.",
	"admin.apply": "Aplicar traducciones",
	"admin.apply_result.one": "{{written}} traducción guardada.",
	"admin.apply_result.other": "{{written}} traducciones guardadas.",
	"admin.apply_skipped": "{{skipped}} omitidas porque el texto se rellenó mientras tanto.",
	"admin.apply_invalid": "{{invalid}} no guardadas; consulte las filas marcadas.",
	"admin.skipped_label": "Claves omitidas",
	"admin.apply_rejected.title": "Traducciones no guardadas",
	"admin.apply_rejected.body": "Las sugerencias no se pudieron guardar. No se cambió nada. Vuelva a intentarlo.",
	"admin.apply_unknown.title": "Resultado desconocido",
	"admin.apply_unknown.body": "La respuesta se interrumpió, así que puede que algunas traducciones ya estén guardadas. Vuelva a cargar las sugerencias antes de aplicar de nuevo.",
	"admin.apply_unknown.reconcile": "Volver a cargar sugerencias",
	"admin.discard_failed": "La sugerencia no se descartó. Vuelva a intentarlo.",
	"admin.row_invalid": "Esta sugerencia no se guardó. Edítela o descártela.",
	"admin.conflict.body": "Ya hay una traducción con IA en curso para {{language}}. Espere a que termine y luego inicie el siguiente bloque.",
	"admin.run.queued.title": "Traducción en cola",
	"admin.run.queued.body": "La ejecución comenzará en breve. Puede cambiar el filtro o salir de esta página; la ejecución continúa.",
	"admin.run.running.title": "Traduciendo {{language}}",
	"admin.run.running.body": "{{processed}} de {{total}} textos procesados. Puede cambiar el filtro o salir de esta página; la ejecución continúa.",
	"admin.run.finished.title": "Última ejecución completada",
	"admin.run.finished.body": "{{generated}} sugerencias creadas, {{skipped}} textos omitidos. Revíselas antes de que se guarden.",
	"admin.run.partial.title": "Última ejecución completada parcialmente",
	"admin.run.partial.body": "{{generated}} sugerencias creadas; {{failed}} textos no se pudieron traducir. Inicie de nuevo para reintentar el resto.",
	"admin.run.provider_stop.title": "Última ejecución detenida",
	"admin.run.provider_stop.body": "El servicio de IA no estuvo disponible tras {{processed}} de {{total}} textos. Las {{generated}} sugerencias creadas antes se conservan. Vuelva a intentarlo más tarde.",
	"admin.run.cancelled.title": "Última ejecución cancelada",
	"admin.run.cancelled.body": "Cancelada tras {{processed}} de {{total}} textos. Las {{generated}} sugerencias creadas antes de cancelar se conservan.",
	"admin.run.failed.title": "Última ejecución fallida",
	"admin.run.failed.body": "La ejecución se detuvo inesperadamente. Las sugerencias creadas antes se conservan. Abra los detalles de la tarea para ver el registro o inicie de nuevo.",
	"review.title": "Sugerencias para revisar",
	"review.dialog_title": "Revisar sugerencias",
	"review.dialog_hint": "Edite una sugerencia si es necesario y luego aplíquela. Hasta entonces no se guarda nada.",
	"review.column.source": "Original",
	"review.column.target": "Sugerencia",
	"review.close": "Cerrar",
	"review.close_label": "Cerrar revisión",
	"review.loading": "Cargando sugerencias…",
	"review.load_error.title": "No se pudieron cargar las sugerencias",
	"review.load_error.body": "No se ha cambiado nada. Vuelva a intentarlo o cierre esta ventana y ábrala más tarde.",
	"review.empty.title": "No queda nada por revisar",
	"review.empty.body": "Todas las sugerencias de este esquema se han aplicado o descartado. Inicie una nueva ejecución para obtener más.",
	"review.edited": "Editada",
	"review.no_permission": "Puede ver esta sugerencia, pero no aplicarla ni descartarla.",
	"review.discard_failed": "La sugerencia no se descartó. Vuelva a intentarlo.",
	"review.dirty.title": "¿Cerrar sin aplicar?",
	"review.dirty.body.one": "Ha editado {{count}} sugerencia que aún no se ha aplicado. Si cierra ahora, perderá el cambio. La sugerencia sigue pendiente de revisión.",
	"review.dirty.body.other": "Ha editado {{count}} sugerencias que aún no se han aplicado. Si cierra ahora, perderá los cambios. Las sugerencias siguen pendientes de revisión.",
	"review.dirty.confirm": "Cerrar y perder los cambios",
	"review.dirty.cancel": "Seguir revisando",
	"review.apply": "Aplicar",
	"review.apply_all": "Aplicar las {{count}}",
	"review.discard": "Descartar sugerencia",
	"review.object": "Objeto",
	"review.value_label": "Traducción ({{language}})",
	"review.outcome": "{{written}} guardadas, {{skipped}} omitidas porque ya existe una traducción, {{failed}} sin guardar.",
	"review.more": "Hay más sugerencias pendientes. Aparecen en esta lista a medida que aplica o descarta estas.",
	"review.type.object_type": "ObjectType",
	"review.type.object_type_attribute": "Atributo",
	"review.type.select_option": "Opción de selección",
	"review.type.object_value": "Valor",
	"review.type.status": "Estado",
	"review.type.reference_type": "Tipo de referencia",
	"schema.run.reviewed.body": "{{generated}} sugerencias creadas. Todas han sido revisadas.",
	"error.conflict.title": "La traducción con IA no puede iniciarse",
	"error.conflict.body": "La ejecución fue rechazada. Si el plugin se acaba de actualizar, un administrador debe reiniciar primero el worker. No se ha cambiado nada."
}, k = {
	"panel.action": "Traduire avec l'IA",
	"panel.pending": "Préparation des suggestions…",
	"panel.nothing_eligible": "Tous les champs cibles sont remplis ou modifiés. Rien à suggérer.",
	"panel.prerequisite": "Activez au moins deux langues pour ce schéma afin de traduire les statuts et les types de référence.",
	"panel.conflict": "Des suggestions sont déjà en préparation pour cet élément ou son schéma. Réessayez une fois terminé.",
	"schema.heading": "Traduction par IA",
	"schema.tab": "Traduction par IA",
	"schema.intro": "Suggère les traductions manquantes pour les types que vous sélectionnez ci-dessous (ObjectTypes, attributs, options de sélection, valeurs d'objet, statuts et types de référence) dans toutes les langues cibles activées. Vous validez chaque suggestion avant son enregistrement ; rien n'est enregistré automatiquement.",
	"schema.kinds.legend": "Traduire",
	"schema.kinds.object_type": "ObjectTypes",
	"schema.kinds.object_type_attribute": "Attributs",
	"schema.kinds.select_option": "Options de sélection",
	"schema.kinds.object_value": "Valeurs d'objet",
	"schema.kinds.status": "Statuts",
	"schema.kinds.reference_type": "Types de référence",
	"schema.kinds.none_selected": "Sélectionnez au moins un type pour vérifier ou lancer une exécution.",
	"schema.missing.loading": "Comptage des traductions manquantes…",
	"schema.missing.one": "{{count}} traduction manquante dans cette sélection.",
	"schema.missing.other": "{{count}} traductions manquantes dans cette sélection.",
	"schema.missing.none": "Aucune traduction manquante dans cette sélection.",
	"schema.missing.waiting.one": "{{count}} d'entre elles a déjà une suggestion en attente de relecture.",
	"schema.missing.waiting.other": "{{count}} d'entre elles ont déjà une suggestion en attente de relecture.",
	"schema.missing.all_waiting": "Chaque traduction manquante de cette sélection a déjà une suggestion en attente de relecture.",
	"schema.missing.at_least": "Au moins {{count}} traductions manquantes dans cette sélection. La vérification s'est arrêtée à {{limit}} éléments nécessitant une traduction.",
	"schema.open_count.one": "{{count}} suggestion attend une validation dans ce schéma.",
	"schema.open_count.other": "{{count}} suggestions attendent une validation dans ce schéma.",
	"schema.review.open": "Valider les suggestions",
	"schema.empty.title": "Aucune traduction par IA n'a encore été exécutée",
	"schema.empty.body": "Lancez une exécution pour obtenir des suggestions de traductions manquantes. Vous les validez et les appliquez avant tout enregistrement.",
	"schema.start": "Traduire le schéma avec l'IA",
	"schema.prerequisite": "Activez au moins une langue cible pour ce schéma afin de demander des traductions.",
	"schema.limit.label": "Au plus",
	"schema.limit.option": "{{count}} éléments",
	"schema.check.action": "Vérifier",
	"schema.check.again": "Vérifier à nouveau",
	"schema.check.idle": "Vérifiez combien de traductions manquent dans cette sélection.",
	"schema.check.failed": "La vérification ne s'est pas terminée. Vérifiez à nouveau ou lancez quand même une exécution.",
	"schema.check.stale": "Ce résultat n'est plus à jour. Vérifiez à nouveau pour voir le nombre actuel.",
	"schema.run_limit": "Une exécution traduit au plus {{limit}} éléments.",
	"start.confirm.schema.title": "Traduire ce schéma avec l'IA ?",
	"start.confirm.admin.title": "Traduire les textes manquants avec l'IA ?",
	"start.confirm.background": "La traduction s'exécute en tâche de fond et prend quelques minutes.",
	"start.confirm.schema.scope": "Elle couvre les types sélectionnés dans toutes les langues cibles activées, au plus {{limit}} éléments.",
	"start.confirm.admin.scope.one": "Cette exécution couvre {{count}} texte manquant dans ce filtre.",
	"start.confirm.admin.scope.other": "Cette exécution couvre {{count}} textes manquants dans ce filtre.",
	"start.confirm.admin.scope.capped": "Cette exécution couvre {{limit}} des {{total}} textes manquants de ce filtre. Lancez une autre exécution pour le reste.",
	"start.confirm.admin.scope.unknown": "Cette exécution couvre les textes manquants de ce filtre, jusqu'à {{limit}} par exécution.",
	"start.confirm.result": "Le résultat est une liste de suggestions à valider. Rien n'est enregistré automatiquement, et vous pouvez quitter cette page pendant l'exécution.",
	"start.confirm.start": "Lancer la traduction",
	"schema.conflict.body": "Une traduction par IA est déjà en cours pour ce schéma. Attendez qu'elle se termine, puis relancez.",
	"schema.run.queued.title": "Traduction en file d'attente",
	"schema.run.queued.body": "L'exécution démarre bientôt. Vous pouvez quitter cette page.",
	"schema.run.running.title": "Traduction en cours",
	"schema.run.running.body": "{{processed}} sur {{total}} éléments traités. Vous pouvez quitter cette page ; l'exécution continue.",
	"schema.run.finished.title": "Dernière exécution terminée",
	"schema.run.finished.body": "{{generated}} suggestions créées, {{skipped}} éléments ignorés. Choisissez « Valider les suggestions » pour les vérifier et les appliquer.",
	"schema.run.partial.title": "Dernière exécution partiellement terminée",
	"schema.run.partial.body": "{{generated}} suggestions créées ; {{failed}} éléments n'ont pas pu être traduits. Validez les suggestions créées, puis relancez pour réessayer le reste.",
	"schema.run.provider_stop.title": "Dernière exécution arrêtée",
	"schema.run.provider_stop.body": "Le service d'IA était indisponible après {{processed}} sur {{total}} éléments. Les {{generated}} suggestions créées avant sont conservées. Réessayez plus tard.",
	"schema.run.cancelled.title": "Dernière exécution annulée",
	"schema.run.cancelled.body": "Annulée après {{processed}} sur {{total}} éléments. Les {{generated}} suggestions créées avant l'annulation sont conservées.",
	"schema.run.failed.title": "Dernière exécution échouée",
	"schema.run.failed.body": "L'exécution s'est arrêtée de manière inattendue. Les suggestions créées avant sont conservées. Ouvrez les détails de la tâche pour le journal, ou relancez.",
	"run.started": "Démarrée {{datetime}}",
	"run.task_link": "Ouvrir les détails de la tâche",
	"run.waiting_worker.title": "En attente d'un worker",
	"run.waiting_worker.body": "L'exécution n'a pas démarré après 2 minutes. Elle démarre dès qu'un worker est libre, et rien n'est perdu pendant l'attente. Si elle reste en attente, demandez à un administrateur de vérifier le worker.",
	"run.stalled.title": "Aucune progression depuis plus de 2 minutes",
	"run.stalled.body": "Le service d'IA est peut-être lent, ou le worker s'est peut-être arrêté. Les suggestions déjà créées sont conservées. Si rien ne change, demandez à un administrateur de vérifier la tâche.",
	"run.dismiss": "Masquer ce résultat",
	"styles.refused.section": "Le style de la section de traduction par IA n'a pas pu être appliqué, elle n'est donc pas affichée. La traduction manuelle fonctionne toujours.",
	"error.try_again": "Réessayer",
	"error.timeout.title": "Service d'IA indisponible",
	"error.timeout.body": "Le service d'IA n'a pas pu être contacté ou n'a pas répondu à temps. Rien n'a été modifié. Réessayez dans un instant.",
	"error.unreachable.title": "Service d'IA indisponible",
	"error.unreachable.body": "Le service d'IA n'a pas pu être contacté ou n'a pas répondu à temps. Rien n'a été modifié. Réessayez dans un instant.",
	"error.rate_limited.title": "Service d'IA indisponible",
	"error.rate_limited.body": "Le service d'IA n'a pas pu être contacté ou n'a pas répondu à temps. Rien n'a été modifié. Réessayez dans un instant.",
	"error.not_configured.title": "La traduction par IA est indisponible",
	"error.not_configured.body": "La traduction par IA n'est pas correctement configurée. Demandez à un administrateur de vérifier la configuration de l'IA. La traduction manuelle fonctionne toujours.",
	"error.permission.title": "Autorisation requise",
	"error.permission.body": "Vous n'avez plus l'autorisation pour cette traduction par IA. La traduction manuelle fonctionne toujours. Demandez l'accès à un administrateur.",
	"error.input_rejected.title": "La traduction par IA a échoué",
	"error.input_rejected.body": "La requête s'est arrêtée de manière inattendue. Rien n'a été modifié. Réessayez.",
	"error.invalid_result.title": "La traduction par IA a échoué",
	"error.invalid_result.body": "La requête s'est arrêtée de manière inattendue. Rien n'a été modifié. Réessayez.",
	"error.unexpected.title": "La traduction par IA a échoué",
	"error.unexpected.body": "La requête s'est arrêtée de manière inattendue. Rien n'a été modifié. Réessayez.",
	"styles.refused": "Le style de l'action de traduction par IA n'a pas pu être appliqué, elle n'est donc pas affichée. La traduction manuelle fonctionne toujours.",
	"admin.action": "Traduire avec l'IA",
	"admin.limit.label": "Au plus",
	"admin.limit.option": "{{count}} textes",
	"admin.eligible.one": "{{count}} texte manquant dans ce filtre peut être traduit. Une exécution couvre jusqu'à {{limit}}.",
	"admin.eligible.other": "{{count}} textes manquants dans ce filtre peuvent être traduits. Une exécution couvre jusqu'à {{limit}}.",
	"admin.nothing_missing": "Aucune traduction manquante dans ce filtre.",
	"admin.missing_not_eligible": "Les textes manquants de ce filtre ne peuvent pas être traduits par IA. Ce sont des chaînes techniques, elles ont déjà une suggestion ouverte, ou elles ont été écartées auparavant. Traduisez-les manuellement.",
	"admin.review.one": "Valider {{count}} suggestion",
	"admin.review.other": "Valider {{count}} suggestions",
	"admin.review.heading.one": "{{count}} suggestion à valider pour {{language}}",
	"admin.review.heading.other": "{{count}} suggestions à valider pour {{language}}",
	"admin.review.showing": "Affichage de {{shown}} sur {{total}} suggestions. Appliquez ou écartez celles-ci pour voir le reste.",
	"admin.review.instruction": "Modifiez les suggestions si nécessaire, puis choisissez Appliquer les traductions. Appuyer sur Entrée n'enregistre pas une suggestion.",
	"admin.review.discard_help": "Les suggestions écartées ne sont pas proposées à nouveau.",
	"admin.review.back": "Retour à tous les textes",
	"admin.review.discard": "Écarter la suggestion",
	"admin.review.readonly": "Vous pouvez valider ces suggestions. Les enregistrer ou les écarter nécessite l'autorisation de modifier les traductions.",
	"admin.apply": "Appliquer les traductions",
	"admin.apply_result.one": "{{written}} traduction enregistrée.",
	"admin.apply_result.other": "{{written}} traductions enregistrées.",
	"admin.apply_skipped": "{{skipped}} ignorées car le texte a été rempli entre-temps.",
	"admin.apply_invalid": "{{invalid}} non enregistrées ; voir les lignes signalées.",
	"admin.skipped_label": "Clés ignorées",
	"admin.apply_rejected.title": "Traductions non enregistrées",
	"admin.apply_rejected.body": "Les suggestions n'ont pas pu être enregistrées. Rien n'a été modifié. Réessayez.",
	"admin.apply_unknown.title": "Résultat inconnu",
	"admin.apply_unknown.body": "La réponse a été interrompue ; certaines traductions sont peut-être déjà enregistrées. Rechargez les suggestions avant de réappliquer.",
	"admin.apply_unknown.reconcile": "Recharger les suggestions",
	"admin.discard_failed": "La suggestion n'a pas été écartée. Réessayez.",
	"admin.row_invalid": "Cette suggestion n'a pas été enregistrée. Modifiez-la ou abandonnez-la.",
	"admin.conflict.body": "Une traduction par IA est déjà en cours pour {{language}}. Attendez qu'elle se termine, puis lancez le bloc suivant.",
	"admin.run.queued.title": "Traduction en file d'attente",
	"admin.run.queued.body": "L'exécution démarre bientôt. Vous pouvez changer le filtre ou quitter cette page ; l'exécution continue.",
	"admin.run.running.title": "Traduction de {{language}}",
	"admin.run.running.body": "{{processed}} sur {{total}} textes traités. Vous pouvez changer le filtre ou quitter cette page ; l'exécution continue.",
	"admin.run.finished.title": "Dernière exécution terminée",
	"admin.run.finished.body": "{{generated}} suggestions créées, {{skipped}} textes ignorés. Validez-les avant leur enregistrement.",
	"admin.run.partial.title": "Dernière exécution partiellement terminée",
	"admin.run.partial.body": "{{generated}} suggestions créées ; {{failed}} textes n'ont pas pu être traduits. Relancez pour réessayer le reste.",
	"admin.run.provider_stop.title": "Dernière exécution arrêtée",
	"admin.run.provider_stop.body": "Le service d'IA était indisponible après {{processed}} sur {{total}} textes. Les {{generated}} suggestions créées avant sont conservées. Réessayez plus tard.",
	"admin.run.cancelled.title": "Dernière exécution annulée",
	"admin.run.cancelled.body": "Annulée après {{processed}} sur {{total}} textes. Les {{generated}} suggestions créées avant l'annulation sont conservées.",
	"admin.run.failed.title": "Dernière exécution échouée",
	"admin.run.failed.body": "L'exécution s'est arrêtée de manière inattendue. Les suggestions créées avant sont conservées. Ouvrez les détails de la tâche pour le journal, ou relancez.",
	"review.title": "Suggestions à valider",
	"review.dialog_title": "Valider les suggestions",
	"review.dialog_hint": "Modifiez une suggestion si nécessaire, puis appliquez-la. Rien n'est enregistré avant.",
	"review.column.source": "Original",
	"review.column.target": "Suggestion",
	"review.close": "Fermer",
	"review.close_label": "Fermer la validation",
	"review.loading": "Chargement des suggestions…",
	"review.load_error.title": "Impossible de charger les suggestions",
	"review.load_error.body": "Rien n'a été modifié. Réessayez, ou fermez cette fenêtre et rouvrez-la plus tard.",
	"review.empty.title": "Plus rien à valider",
	"review.empty.body": "Toutes les suggestions de ce schéma ont été appliquées ou écartées. Lancez une nouvelle exécution pour en obtenir d'autres.",
	"review.edited": "Modifiée",
	"review.no_permission": "Vous pouvez consulter cette suggestion, mais pas l'appliquer ni l'écarter.",
	"review.discard_failed": "La suggestion n'a pas été écartée. Réessayez.",
	"review.dirty.title": "Fermer sans appliquer ?",
	"review.dirty.body.one": "Vous avez modifié {{count}} suggestion qui n'est pas encore appliquée. Si vous fermez maintenant, la modification est perdue. La suggestion reste à valider.",
	"review.dirty.body.other": "Vous avez modifié {{count}} suggestions qui ne sont pas encore appliquées. Si vous fermez maintenant, les modifications sont perdues. Les suggestions restent à valider.",
	"review.dirty.confirm": "Fermer et perdre les modifications",
	"review.dirty.cancel": "Continuer la validation",
	"review.apply": "Appliquer",
	"review.apply_all": "Appliquer les {{count}}",
	"review.discard": "Écarter la suggestion",
	"review.object": "Objet",
	"review.value_label": "Traduction ({{language}})",
	"review.outcome": "{{written}} enregistrées, {{skipped}} ignorées car une traduction existe déjà, {{failed}} non enregistrées.",
	"review.more": "D'autres suggestions attendent. Elles apparaissent dans cette liste à mesure que vous appliquez ou écartez celles-ci.",
	"review.type.object_type": "ObjectType",
	"review.type.object_type_attribute": "Attribut",
	"review.type.select_option": "Option de sélection",
	"review.type.object_value": "Valeur",
	"review.type.status": "Statut",
	"review.type.reference_type": "Type de référence",
	"schema.run.reviewed.body": "{{generated}} suggestions créées. Toutes ont été validées.",
	"error.conflict.title": "La traduction IA ne peut pas démarrer",
	"error.conflict.body": "L'exécution a été refusée. Si le plugin vient d'être mis à jour, un administrateur doit d'abord redémarrer le worker. Rien n'a été modifié."
}, A = {
	"panel.action": "Traduzir com IA",
	"panel.pending": "A preparar sugestões…",
	"panel.nothing_eligible": "Todos os campos de destino estão preenchidos ou editados. Não há nada a sugerir.",
	"panel.prerequisite": "Ative pelo menos dois idiomas para este esquema para traduzir estados e tipos de referência.",
	"panel.conflict": "Já estão a ser preparadas sugestões para este item ou o seu esquema. Tente novamente quando terminar.",
	"schema.heading": "Tradução por IA",
	"schema.tab": "Tradução por IA",
	"schema.intro": "Sugere traduções em falta para os tipos que selecionar abaixo (ObjectTypes, atributos, opções de seleção, valores de objeto, estados e tipos de referência) em todos os idiomas de destino ativados. Revê cada sugestão antes de ser guardada; nada é guardado automaticamente.",
	"schema.kinds.legend": "Traduzir",
	"schema.kinds.object_type": "ObjectTypes",
	"schema.kinds.object_type_attribute": "Atributos",
	"schema.kinds.select_option": "Opções de seleção",
	"schema.kinds.object_value": "Valores de objeto",
	"schema.kinds.status": "Estados",
	"schema.kinds.reference_type": "Tipos de referência",
	"schema.kinds.none_selected": "Selecione pelo menos um tipo para verificar ou iniciar uma execução.",
	"schema.missing.loading": "A contar traduções em falta…",
	"schema.missing.one": "{{count}} tradução em falta nesta seleção.",
	"schema.missing.other": "{{count}} traduções em falta nesta seleção.",
	"schema.missing.none": "Não há traduções em falta nesta seleção.",
	"schema.missing.waiting.one": "{{count}} delas já tem uma sugestão a aguardar revisão.",
	"schema.missing.waiting.other": "{{count}} delas já têm uma sugestão a aguardar revisão.",
	"schema.missing.all_waiting": "Todas as traduções em falta nesta seleção já têm uma sugestão a aguardar revisão.",
	"schema.missing.at_least": "Pelo menos {{count}} traduções em falta nesta seleção. A verificação parou em {{limit}} itens que precisam de tradução.",
	"schema.open_count.one": "{{count}} sugestão aguarda revisão neste esquema.",
	"schema.open_count.other": "{{count}} sugestões aguardam revisão neste esquema.",
	"schema.review.open": "Rever sugestões",
	"schema.empty.title": "Ainda não foi executada nenhuma tradução por IA",
	"schema.empty.body": "Inicie uma execução para obter sugestões de traduções em falta. Revê-as e aplica-as antes de qualquer coisa ser guardada.",
	"schema.start": "Traduzir esquema com IA",
	"schema.prerequisite": "Ative pelo menos um idioma de destino para este esquema para solicitar traduções.",
	"schema.limit.label": "No máximo",
	"schema.limit.option": "{{count}} itens",
	"schema.check.action": "Verificar",
	"schema.check.again": "Verificar novamente",
	"schema.check.idle": "Verifique quantas traduções em falta existem nesta seleção.",
	"schema.check.failed": "A verificação não foi concluída. Verifique novamente ou inicie uma execução mesmo assim.",
	"schema.check.stale": "Este resultado está desatualizado. Verifique novamente para ver o número atual.",
	"schema.run_limit": "Uma execução traduz no máximo {{limit}} itens.",
	"start.confirm.schema.title": "Traduzir este esquema com IA?",
	"start.confirm.admin.title": "Traduzir os textos em falta com IA?",
	"start.confirm.background": "A tradução é executada como tarefa em segundo plano e demora alguns minutos.",
	"start.confirm.schema.scope": "Abrange os tipos selecionados em todos os idiomas de destino ativados, no máximo {{limit}} itens.",
	"start.confirm.admin.scope.one": "Esta execução abrange {{count}} texto em falta neste filtro.",
	"start.confirm.admin.scope.other": "Esta execução abrange {{count}} textos em falta neste filtro.",
	"start.confirm.admin.scope.capped": "Esta execução abrange {{limit}} dos {{total}} textos em falta neste filtro. Inicie outra execução para os restantes.",
	"start.confirm.admin.scope.unknown": "Esta execução abrange os textos em falta neste filtro, até {{limit}} por execução.",
	"start.confirm.result": "O resultado são sugestões para rever. Nada é guardado automaticamente e pode sair desta página enquanto a execução decorre.",
	"start.confirm.start": "Iniciar tradução",
	"schema.conflict.body": "Já está a decorrer uma tradução por IA para este esquema. Aguarde que termine e inicie novamente.",
	"schema.run.queued.title": "Tradução em fila",
	"schema.run.queued.body": "A execução começa em breve. Pode sair desta página.",
	"schema.run.running.title": "Tradução em curso",
	"schema.run.running.body": "{{processed}} de {{total}} itens processados. Pode sair desta página; a execução continua.",
	"schema.run.finished.title": "Última execução concluída",
	"schema.run.finished.body": "{{generated}} sugestões criadas, {{skipped}} itens ignorados. Escolha «Rever sugestões» para as rever e aplicar.",
	"schema.run.partial.title": "Última execução parcialmente concluída",
	"schema.run.partial.body": "{{generated}} sugestões criadas; {{failed}} itens não puderam ser traduzidos. Reveja as sugestões criadas e depois inicie novamente para tentar o resto.",
	"schema.run.provider_stop.title": "Última execução interrompida",
	"schema.run.provider_stop.body": "O serviço de IA ficou indisponível após {{processed}} de {{total}} itens. As {{generated}} sugestões criadas antes são mantidas. Tente novamente mais tarde.",
	"schema.run.cancelled.title": "Última execução cancelada",
	"schema.run.cancelled.body": "Cancelada após {{processed}} de {{total}} itens. As {{generated}} sugestões criadas antes do cancelamento são mantidas.",
	"schema.run.failed.title": "Última execução falhou",
	"schema.run.failed.body": "A execução parou inesperadamente. As sugestões criadas antes são mantidas. Abra os detalhes da tarefa para o registo ou inicie novamente.",
	"run.started": "Iniciada {{datetime}}",
	"run.task_link": "Abrir detalhes da tarefa",
	"run.waiting_worker.title": "À espera de um worker",
	"run.waiting_worker.body": "A execução não começou após 2 minutos. Começa assim que um worker estiver livre e nada se perde enquanto espera. Se continuar à espera, peça a um administrador que verifique o worker.",
	"run.stalled.title": "Sem progresso há mais de 2 minutos",
	"run.stalled.body": "O serviço de IA pode estar lento ou o worker pode ter parado. As sugestões já criadas são mantidas. Se nada mudar, peça a um administrador que verifique a tarefa.",
	"run.dismiss": "Ocultar este resultado",
	"styles.refused.section": "O estilo da secção de tradução por IA não pôde ser aplicado, por isso não é apresentada. A tradução manual continua a funcionar.",
	"error.try_again": "Tentar novamente",
	"error.timeout.title": "Serviço de IA indisponível",
	"error.timeout.body": "O serviço de IA não pôde ser contactado ou não respondeu a tempo. Nada foi alterado. Tente novamente dentro de momentos.",
	"error.unreachable.title": "Serviço de IA indisponível",
	"error.unreachable.body": "O serviço de IA não pôde ser contactado ou não respondeu a tempo. Nada foi alterado. Tente novamente dentro de momentos.",
	"error.rate_limited.title": "Serviço de IA indisponível",
	"error.rate_limited.body": "O serviço de IA não pôde ser contactado ou não respondeu a tempo. Nada foi alterado. Tente novamente dentro de momentos.",
	"error.not_configured.title": "A tradução por IA está indisponível",
	"error.not_configured.body": "A tradução por IA não está configurada corretamente. Peça a um administrador para verificar a configuração da IA. A tradução manual continua a funcionar.",
	"error.permission.title": "Permissão necessária",
	"error.permission.body": "Já não tem permissão para esta tradução por IA. A tradução manual continua a funcionar. Peça acesso a um administrador.",
	"error.input_rejected.title": "A tradução por IA falhou",
	"error.input_rejected.body": "O pedido parou inesperadamente. Nada foi alterado. Tente novamente.",
	"error.invalid_result.title": "A tradução por IA falhou",
	"error.invalid_result.body": "O pedido parou inesperadamente. Nada foi alterado. Tente novamente.",
	"error.unexpected.title": "A tradução por IA falhou",
	"error.unexpected.body": "O pedido parou inesperadamente. Nada foi alterado. Tente novamente.",
	"styles.refused": "O estilo da ação de tradução por IA não pôde ser aplicado, por isso não é apresentada. A tradução manual continua a funcionar.",
	"admin.action": "Traduzir com IA",
	"admin.limit.label": "No máximo",
	"admin.limit.option": "{{count}} textos",
	"admin.eligible.one": "{{count}} texto em falta neste filtro pode ser traduzido. Uma execução cobre até {{limit}}.",
	"admin.eligible.other": "{{count}} textos em falta neste filtro podem ser traduzidos. Uma execução cobre até {{limit}}.",
	"admin.nothing_missing": "Nenhuma tradução em falta neste filtro.",
	"admin.missing_not_eligible": "Os textos em falta neste filtro não podem ser traduzidos por IA. São cadeias técnicas, já têm uma sugestão aberta ou foram descartados antes. Traduza-os manualmente.",
	"admin.review.one": "Rever {{count}} sugestão",
	"admin.review.other": "Rever {{count}} sugestões",
	"admin.review.heading.one": "{{count}} sugestão para rever em {{language}}",
	"admin.review.heading.other": "{{count}} sugestões para rever em {{language}}",
	"admin.review.showing": "A mostrar {{shown}} de {{total}} sugestões. Aplique ou descarte estas para ver o resto.",
	"admin.review.instruction": "Edite as sugestões conforme necessário e, em seguida, escolha Aplicar traduções. Premir Enter não guarda uma sugestão.",
	"admin.review.discard_help": "As sugestões descartadas não são propostas novamente.",
	"admin.review.back": "Voltar a todos os textos",
	"admin.review.discard": "Descartar sugestão",
	"admin.review.readonly": "Pode rever estas sugestões. Guardá-las ou descartá-las requer permissão para editar traduções.",
	"admin.apply": "Aplicar traduções",
	"admin.apply_result.one": "{{written}} tradução guardada.",
	"admin.apply_result.other": "{{written}} traduções guardadas.",
	"admin.apply_skipped": "{{skipped}} ignoradas porque o texto foi preenchido entretanto.",
	"admin.apply_invalid": "{{invalid}} não guardadas; consulte as linhas assinaladas.",
	"admin.skipped_label": "Chaves ignoradas",
	"admin.apply_rejected.title": "Traduções não guardadas",
	"admin.apply_rejected.body": "As sugestões não puderam ser guardadas. Nada foi alterado. Tente novamente.",
	"admin.apply_unknown.title": "Resultado desconhecido",
	"admin.apply_unknown.body": "A resposta foi interrompida, pelo que algumas traduções podem já estar guardadas. Recarregue as sugestões antes de aplicar novamente.",
	"admin.apply_unknown.reconcile": "Recarregar sugestões",
	"admin.discard_failed": "A sugestão não foi descartada. Tente novamente.",
	"admin.row_invalid": "Esta sugestão não foi guardada. Edite-a ou descarte-a.",
	"admin.conflict.body": "Já está em curso uma tradução por IA para {{language}}. Aguarde que termine e inicie o bloco seguinte.",
	"admin.run.queued.title": "Tradução em fila",
	"admin.run.queued.body": "A execução começa em breve. Pode alterar o filtro ou sair desta página; a execução continua.",
	"admin.run.running.title": "A traduzir {{language}}",
	"admin.run.running.body": "{{processed}} de {{total}} textos processados. Pode alterar o filtro ou sair desta página; a execução continua.",
	"admin.run.finished.title": "Última execução concluída",
	"admin.run.finished.body": "{{generated}} sugestões criadas, {{skipped}} textos ignorados. Reveja-as antes de serem guardadas.",
	"admin.run.partial.title": "Última execução parcialmente concluída",
	"admin.run.partial.body": "{{generated}} sugestões criadas; {{failed}} textos não puderam ser traduzidos. Inicie novamente para tentar o resto.",
	"admin.run.provider_stop.title": "Última execução interrompida",
	"admin.run.provider_stop.body": "O serviço de IA ficou indisponível após {{processed}} de {{total}} textos. As {{generated}} sugestões criadas antes são mantidas. Tente novamente mais tarde.",
	"admin.run.cancelled.title": "Última execução cancelada",
	"admin.run.cancelled.body": "Cancelada após {{processed}} de {{total}} textos. As {{generated}} sugestões criadas antes do cancelamento são mantidas.",
	"admin.run.failed.title": "Última execução falhou",
	"admin.run.failed.body": "A execução parou inesperadamente. As sugestões criadas antes são mantidas. Abra os detalhes da tarefa para o registo ou inicie novamente.",
	"review.title": "Sugestões para rever",
	"review.dialog_title": "Rever sugestões",
	"review.dialog_hint": "Edite uma sugestão se necessário e depois aplique-a. Até lá, nada é guardado.",
	"review.column.source": "Original",
	"review.column.target": "Sugestão",
	"review.close": "Fechar",
	"review.close_label": "Fechar revisão",
	"review.loading": "A carregar sugestões…",
	"review.load_error.title": "Não foi possível carregar as sugestões",
	"review.load_error.body": "Nada foi alterado. Tente novamente ou feche esta janela e abra-a mais tarde.",
	"review.empty.title": "Nada mais para rever",
	"review.empty.body": "Todas as sugestões deste esquema foram aplicadas ou descartadas. Inicie uma nova execução para obter mais.",
	"review.edited": "Editada",
	"review.no_permission": "Pode ver esta sugestão, mas não aplicá-la nem descartá-la.",
	"review.discard_failed": "A sugestão não foi descartada. Tente novamente.",
	"review.dirty.title": "Fechar sem aplicar?",
	"review.dirty.body.one": "Editou {{count}} sugestão que ainda não foi aplicada. Se fechar agora, a alteração perde-se. A sugestão continua por rever.",
	"review.dirty.body.other": "Editou {{count}} sugestões que ainda não foram aplicadas. Se fechar agora, as alterações perdem-se. As sugestões continuam por rever.",
	"review.dirty.confirm": "Fechar e perder as alterações",
	"review.dirty.cancel": "Continuar a rever",
	"review.apply": "Aplicar",
	"review.apply_all": "Aplicar todas as {{count}}",
	"review.discard": "Descartar sugestão",
	"review.object": "Objeto",
	"review.value_label": "Tradução ({{language}})",
	"review.outcome": "{{written}} guardadas, {{skipped}} ignoradas porque já existe uma tradução, {{failed}} não guardadas.",
	"review.more": "Há mais sugestões à espera. Aparecem nesta lista à medida que aplica ou descarta estas.",
	"review.type.object_type": "ObjectType",
	"review.type.object_type_attribute": "Atributo",
	"review.type.select_option": "Opção de seleção",
	"review.type.object_value": "Valor",
	"review.type.status": "Estado",
	"review.type.reference_type": "Tipo de referência",
	"schema.run.reviewed.body": "{{generated}} sugestões criadas. Todas foram revistas.",
	"error.conflict.title": "A tradução com IA não pode iniciar",
	"error.conflict.body": "A execução foi recusada. Se o plugin acabou de ser atualizado, um administrador tem de reiniciar primeiro o worker. Nada foi alterado."
}, j = ".aitr-panel{flex-direction:column;gap:8px;min-width:0;display:flex}.aitr-panel .aitr-helper{color:hsl(var(--muted-foreground));overflow-wrap:anywhere;margin:0;font-size:12px;line-height:16px}.aitr-panel .aitr-pending{color:hsl(var(--muted-foreground));align-items:center;gap:8px;margin:0;font-size:12px;line-height:16px;display:flex}.aitr-panel .aitr-spinner{flex:none;width:16px;height:16px}.aitr-panel .aitr-notice{border:1px solid hsl(var(--border));background:hsl(var(--muted));color:hsl(var(--foreground));border-radius:8px;align-items:flex-start;gap:8px;padding:16px;font-size:12px;line-height:16px;display:flex}.aitr-panel .aitr-notice svg{flex:none;width:16px;height:16px}.aitr-panel .aitr-notice span{overflow-wrap:anywhere;min-width:0}.aitr-panel .aitr-error{border:1px solid hsl(var(--destructive) / .3);background:hsl(var(--destructive) / .1);border-radius:8px;flex-direction:column;gap:8px;padding:16px;display:flex}.aitr-panel .aitr-error-title{color:#b91c1c;outline:none;align-items:center;gap:8px;margin:0;font-size:12px;font-weight:600;line-height:16px;display:flex}.dark .aitr-panel .aitr-error-title{color:#f87171}.aitr-panel .aitr-error-title svg{flex:none;width:16px;height:16px}.aitr-panel .aitr-error-body{color:hsl(var(--foreground));overflow-wrap:anywhere;margin:0;font-size:12px;line-height:16px}.aitr-panel .aitr-styles-refused{border:1px solid hsl(var(--border));background:hsl(var(--muted));color:hsl(var(--foreground));border-radius:8px;padding:16px;font-size:12px;line-height:16px}@media (prefers-reduced-motion:no-preference){.aitr-panel .aitr-spinner{animation:1s linear infinite aitr-spin}}@keyframes aitr-spin{0%{transform:rotate(0)}to{transform:rotate(360deg)}}", M = "plugins/ai-translation", N = `${M}/data/status`, P = `${M}/data/suggestions`, F = `${M}/data/generate`;
`${M}`;
var I = `${M}/data/runs`;
function L(e) {
	return `${M}/data/suggestions/${e}`;
}
`${M}`;
var R = `${M}/ui/candidates`, z = `${M}/ui/suggestions`, B = `${M}/ui/runs`, ee = `${M}/ui/apply`;
function V(e) {
	return `${M}/ui/suggestions/${e}`;
}
var H = 55e3, U = 2e3, W = [
	100,
	200,
	500,
	1e3
];
function G(e) {
	let t = Number(e);
	return W.includes(t) ? t : 100;
}
var te = 12e4, ne = /* @__PURE__ */ new Set([
	"timeout",
	"unreachable",
	"rate_limited",
	"input_rejected",
	"invalid_result",
	"unexpected"
]);
function re(e) {
	return ne.has(e);
}
var ie = {
	timeout: {
		titleKey: "error.timeout.title",
		title: "AI service unavailable",
		bodyKey: "error.timeout.body",
		body: "The AI service could not be reached or did not answer in time. Nothing was changed. Try again in a moment."
	},
	unreachable: {
		titleKey: "error.unreachable.title",
		title: "AI service unavailable",
		bodyKey: "error.unreachable.body",
		body: "The AI service could not be reached or did not answer in time. Nothing was changed. Try again in a moment."
	},
	rate_limited: {
		titleKey: "error.rate_limited.title",
		title: "AI service unavailable",
		bodyKey: "error.rate_limited.body",
		body: "The AI service could not be reached or did not answer in time. Nothing was changed. Try again in a moment."
	},
	not_configured: {
		titleKey: "error.not_configured.title",
		title: "AI translation is unavailable",
		bodyKey: "error.not_configured.body",
		body: "AI translation is not set up correctly. Ask an administrator to check the AI configuration. Manual translation still works."
	},
	permission: {
		titleKey: "error.permission.title",
		title: "Permission required",
		bodyKey: "error.permission.body",
		body: "You no longer have permission for this AI translation. Manual translation still works. Ask an administrator for access."
	},
	input_rejected: {
		titleKey: "error.input_rejected.title",
		title: "AI translation failed",
		bodyKey: "error.input_rejected.body",
		body: "The request stopped unexpectedly. Nothing was changed. Try again."
	},
	invalid_result: {
		titleKey: "error.invalid_result.title",
		title: "AI translation failed",
		bodyKey: "error.invalid_result.body",
		body: "The request stopped unexpectedly. Nothing was changed. Try again."
	},
	conflict: {
		titleKey: "error.conflict.title",
		title: "AI translation cannot start",
		bodyKey: "error.conflict.body",
		body: "The run was refused. If the plugin was just updated, an administrator has to restart the worker first. Nothing was changed."
	},
	unexpected: {
		titleKey: "error.unexpected.title",
		title: "AI translation failed",
		bodyKey: "error.unexpected.body",
		body: "The request stopped unexpectedly. Nothing was changed. Try again."
	}
};
function K(e) {
	let t = e?.response?.status, n = e?.response?.data?.detail?.code;
	return t === 401 ? null : t === 403 ? "permission" : t === 409 ? n === "already_running" ? "already_running" : "conflict" : t === 429 ? "rate_limited" : t === 503 ? n === "not_configured" ? "not_configured" : "unreachable" : t === 504 ? "timeout" : t === 502 ? "unreachable" : t === 422 ? n === "input_rejected" ? "input_rejected" : "invalid_result" : typeof t == "number" && t >= 500 || e?.response ? "unexpected" : e?.code === "ECONNABORTED" || e?.code === "ETIMEDOUT" ? "timeout" : "unreachable";
}
function q(e) {
	return typeof e == "string" && e.length > 0 || typeof e == "number" && Number.isFinite(e);
}
function J(e, t) {
	return `${e} ${t}`;
}
function ae(e) {
	if (!e || typeof e != "object") return null;
	let t = e.field, n = e.language_code, r = e.proposed_text, i = e.suggestion_id;
	return typeof t != "string" || t === "" || typeof n != "string" || n === "" || typeof r != "string" || r === "" || !q(i) ? null : {
		field: t,
		language: n,
		value: r,
		reference: i
	};
}
function oe(e, t) {
	let n = new Set((Array.isArray(t) ? t : []).map((e) => J(e.field, e.language))), r = [];
	for (let t of Array.isArray(e) ? e : []) {
		let e = ae(t);
		e && (n.size > 0 && !n.has(J(e.field, e.language)) || r.push(e));
	}
	return r;
}
function se(e, t) {
	return t == null || t === "" || typeof e != "string" || e === "" ? null : {
		translation_type: e,
		entity_id: t
	};
}
async function ce({ api: e, entityType: t, entityId: n } = {}) {
	let r = se(t, n);
	if (!r) return !1;
	try {
		let t = (await e.get("plugins/ai-translation/data/status", { params: r }))?.data ?? {};
		return t.available === !0 || typeof t.open_count == "number" && t.open_count > 0;
	} catch {
		return !1;
	}
}
function le({ api: e, requestScope: t, entityType: n, entityId: r, sessionId: i, scopeRevision: a, registerDraftHandlers: o, acceptDraft: s, getEligiblePairs: c, getSession: l, getRequestScope: u, onEvent: d } = {}) {
	let f = null;
	function p() {
		return f !== null;
	}
	function m() {
		if (typeof c != "function") return [];
		let e = c();
		return Array.isArray(e) ? e : [];
	}
	function h() {
		if (typeof l == "function") {
			let e = l();
			if (e && typeof e == "object") return e;
		}
		return {
			sessionId: i,
			scopeRevision: a
		};
	}
	function g() {
		if (typeof u == "function") {
			let e = u();
			if (e && typeof e == "object") return e;
		}
		return t;
	}
	function _(e, t) {
		let n = oe(e, t);
		if (n.length === 0 || typeof s != "function") return {
			applied: [],
			skipped: [],
			rejected: []
		};
		let { sessionId: r, scopeRevision: i } = h();
		return s({
			sessionId: r,
			scopeRevision: i,
			proposals: n
		});
	}
	async function v() {
		let t = se(n, r);
		if (!t) return {
			applied: [],
			skipped: [],
			rejected: []
		};
		try {
			return _((await e.get(P, { params: t }))?.data, m());
		} catch (e) {
			return K(e), {
				applied: [],
				skipped: [],
				rejected: []
			};
		}
	}
	async function y() {
		if (p()) return {
			ok: !1,
			reason: "pending"
		};
		let t = m();
		if (t.length === 0) return {
			ok: !1,
			reason: "no_eligible"
		};
		let i = g(), a = typeof i?.beginAttempt == "function", o = typeof i?.isCurrent == "function";
		if (!a && !o) return {
			ok: !1,
			reason: "invalid"
		};
		let s = a ? i.beginAttempt() : {
			signal: i.signal,
			isCurrent: () => i.isCurrent()
		};
		if (!s || typeof s.isCurrent != "function") return {
			ok: !1,
			reason: "invalid"
		};
		f = s;
		let c;
		try {
			c = await e.post(F, {
				translation_type: n,
				entity_id: r
			}, {
				signal: s?.signal,
				timeout: H,
				skipRateLimitRetry: !0
			});
		} catch (e) {
			if (f === s && (f = null), s?.signal?.aborted) return {
				ok: !1,
				reason: "aborted"
			};
			let t = K(e);
			return t === null ? {
				ok: !1,
				reason: "ignored"
			} : typeof s?.isCurrent != "function" || !s.isCurrent() ? {
				ok: !1,
				reason: "stale"
			} : (typeof d == "function" && d({
				type: "error",
				code: t
			}), {
				ok: !1,
				reason: "error",
				code: t
			});
		}
		if (f === s && (f = null), typeof s?.isCurrent != "function" || !s.isCurrent()) return {
			ok: !1,
			reason: "stale"
		};
		let l = _(c?.data, t);
		return typeof d == "function" && d({
			type: "generated",
			result: l
		}), {
			ok: !0,
			result: l
		};
	}
	function b() {
		return typeof o == "function" ? o({
			commitDraft: async ({ reference: t, value: i }) => {
				try {
					let a = (await e.post("plugins/ai-translation/data/apply", { items: [{
						suggestion_id: t,
						value: i
					}] }, {
						params: {
							translation_type: n,
							entity_id: r
						},
						skipRateLimitRetry: !0
					}))?.data ?? {}, o = (Array.isArray(a.results) ? a.results : []).find((e) => String(e.suggestion_id) === String(t));
					return o && (o.status === "written" || o.status === "skipped" || o.status === "invalid") ? {
						status: o.status,
						reason: o.reason ?? null
					} : a.written > 0 ? { status: "written" } : a.skipped > 0 ? { status: "skipped" } : { status: "invalid" };
				} catch {
					return { status: "invalid" };
				}
			},
			discardDraft: async ({ reference: t }) => {
				try {
					return await e.delete(L(t), { params: {
						translation_type: n,
						entity_id: r
					} }), !0;
				} catch {
					return !1;
				}
			}
		}) : () => {};
	}
	return {
		isPending: p,
		generate: y,
		loadExistingSuggestions: v,
		registerHandlers: b,
		currentEligible: m
	};
}
var ue = `${M}/data/availability`, de = `${M}/data/open-count`, fe = `${M}/data/schema-suggestions`;
`${M}`;
var pe = [
	"object_type",
	"object_type_attribute",
	"select_option",
	"object_value",
	"status",
	"reference_type"
];
function me(e) {
	if (!Array.isArray(e)) return [];
	let t = new Set(e);
	return pe.filter((e) => t.has(e));
}
function he(e, t, n = !1) {
	if (!Array.isArray(e)) return null;
	let r = new Set(me(t)), i = 0, a = 0;
	for (let t of e) t && r.has(t.translation_type) && (i += Y(t.missing), a += Y(t.waiting));
	return {
		missing: i,
		waiting: a,
		requestable: Math.max(0, i - a),
		truncated: n === !0
	};
}
function ge(e) {
	if (!e || typeof e != "object") return null;
	let t = Y(e.missing);
	return e.truncated === !0 ? {
		key: "schema.missing.at_least",
		count: t
	} : t === 0 ? {
		key: "schema.missing.none",
		count: 0
	} : {
		key: t === 1 ? "schema.missing.one" : "schema.missing.other",
		count: t
	};
}
function _e({ selected: e, summary: t } = {}) {
	return me(e).length === 0 ? "none_selected" : t && t.requestable === 0 ? "nothing_missing" : null;
}
function ve({ schemaId: e, limit: t, translationTypes: n } = {}) {
	let r = new URLSearchParams();
	e != null && e !== "" && r.set("schema_id", String(e)), r.set("limit", String(G(t)));
	for (let e of me(n)) r.append("translation_types", e);
	return r;
}
var ye = /* @__PURE__ */ new Map();
function be(e, t, n) {
	if (e == null || e === "") return null;
	let r = [...me(n)].sort().join(",");
	return `${e}|${G(t)}|${r}`;
}
async function xe({ api: e, schemaId: t, limit: n, translationTypes: r } = {}) {
	let i = G(n), a = be(t, i, r);
	if (a !== null && ye.has(a)) return ye.get(a);
	let o = (async () => {
		try {
			let n = (await e.get("plugins/ai-translation/data/schema-candidates", { params: ve({
				schemaId: t,
				limit: i,
				translationTypes: r
			}) }))?.data ?? {}, a = n.items;
			return {
				ok: !0,
				items: Array.isArray(a) ? a : [],
				truncated: n.truncated === !0,
				limit: W.includes(Number(n.limit)) ? Number(n.limit) : i
			};
		} catch {
			return {
				ok: !1,
				items: null,
				truncated: !1,
				limit: i
			};
		} finally {
			a !== null && ye.delete(a);
		}
	})();
	return a !== null && ye.set(a, o), o;
}
var Se = /* @__PURE__ */ new Set([
	"finished",
	"partial",
	"provider_stop",
	"cancelled",
	"failed"
]);
function Ce(e) {
	return Se.has(e);
}
var we = {
	queued: "loader-circle",
	running: "loader-circle",
	finished: "circle-check",
	partial: "info",
	cancelled: "info",
	provider_stop: "circle-alert",
	failed: "circle-alert"
}, Te = {
	finished: "success",
	provider_stop: "error",
	failed: "error"
};
function Y(e) {
	return Number.isFinite(e) && e > 0 ? Math.floor(e) : 0;
}
function Ee(e) {
	let t = typeof e?.outcome == "string" ? e.outcome : "running", n = Number.isFinite(e?.total) && e.total > 0 ? Math.floor(e.total) : null, r = t === "running" ? n === null ? "queued" : "running" : t, i = r === "queued" || r === "running";
	return {
		key: r,
		icon: we[r] ?? "info",
		tone: Te[r] ?? "neutral",
		processed: Y(e?.attempted),
		total: n,
		determinate: n !== null,
		indeterminate: i && n === null,
		spins: i,
		generated: Y(e?.generated),
		skipped: Y(e?.skipped),
		failed: Y(e?.failed),
		startedAt: e?.started_at ?? null,
		taskId: e?.task_id ?? null
	};
}
function De({ view: e, hasRunRow: t, queuedSinceMs: n, lastProgressAtMs: r, nowMs: i } = {}) {
	let a = e?.key;
	if (a !== "queued" && a !== "running") return null;
	let o = (e) => Number.isFinite(e) && Number.isFinite(i) && i - e >= 12e4;
	return a === "queued" && (t !== !0 || e?.processed === 0) ? o(n) ? "waiting_worker" : null : o(r) ? "stalled" : null;
}
function Oe(e, { counterState: t = "loading", openCount: n = null, dismissedTaskId: r = null, watched: i = !1 } = {}) {
	let a = e?.key;
	return a === "queued" || a === "running" || a !== "finished" ? {
		visible: !0,
		dismissible: !1
	} : r != null && e?.taskId !== null && e?.taskId !== void 0 && String(r) === String(e.taskId) ? {
		visible: !1,
		dismissible: !0
	} : i ? {
		visible: !0,
		dismissible: !0
	} : t === "ready" ? {
		visible: Y(n) > 0,
		dismissible: !0
	} : t === "error" ? {
		visible: !0,
		dismissible: !0
	} : {
		visible: !1,
		dismissible: !1
	};
}
function ke(e, t) {
	return typeof e == "string" ? Object.entries(t ?? {}).reduce((e, [t, n]) => e.replaceAll(`{{${t}}}`, String(n)), e) : "";
}
var X = {
	schemaTitle: "Translate this schema with AI?",
	adminTitle: "Translate the missing texts with AI?",
	background: "The translation runs as a background task and takes a few minutes.",
	schemaScope: "It covers the selected kinds in every enabled target language, at most {{limit}} items.",
	adminScopeOne: "This run covers {{count}} missing text in this filter.",
	adminScopeOther: "This run covers {{count}} missing texts in this filter.",
	adminScopeCapped: "This run covers {{limit}} of the {{total}} missing texts in this filter. Start another run for the rest.",
	adminScopeUnknown: "This run covers the missing texts in this filter, up to {{limit}} per run.",
	result: "The result is suggestions for you to review. Nothing is saved automatically, and you can leave this page while it runs.",
	start: "Start translation"
};
function Ae({ surface: e = "schema", eligibleTotal: t = null, limit: n, t: r } = {}) {
	let i = typeof r == "function" ? r : (e, t) => t, a = G(n), o = e === "admin", s = o ? i("start.confirm.admin.title", X.adminTitle) : i("start.confirm.schema.title", X.schemaTitle), c = i("start.confirm.background", X.background), l;
	l = o ? t > a ? ke(i("start.confirm.admin.scope.capped", X.adminScopeCapped), {
		limit: a,
		total: t
	}) : t === 1 ? ke(i("start.confirm.admin.scope.one", X.adminScopeOne), { count: t }) : t >= 2 ? ke(i("start.confirm.admin.scope.other", X.adminScopeOther), { count: t }) : ke(i("start.confirm.admin.scope.unknown", X.adminScopeUnknown), { limit: a }) : ke(i("start.confirm.schema.scope", X.schemaScope), { limit: a });
	let u = i("start.confirm.result", X.result);
	return {
		title: s,
		message: `${c} ${l}

${u}`,
		confirmLabel: i("start.confirm.start", X.start)
	};
}
function je(e, t) {
	return !e || typeof e != "object" ? !1 : !t || typeof t != "object" || String(e.schemaId ?? "") !== String(t.schemaId ?? "") || String(e.language ?? "") !== String(t.language ?? "");
}
function Me({ api: e, kind: t = "schema", schemaId: n, targetLanguage: r, onEvent: i, schedule: a, cancel: o } = {}) {
	let s = typeof a == "function" ? a : (e, t) => setTimeout(e, t), c = typeof o == "function" ? o : (e) => clearTimeout(e), l = t === "ui" ? B : I, u = t === "ui" ? { target_language: r } : { schema_id: n }, d = null, f = !0, p = !1, m = null, h = !1, g = 0, _ = null, v = !1;
	function y(e) {
		typeof i == "function" && i(e);
	}
	function b() {
		return m !== null && Ce(m.outcome);
	}
	function x() {
		v ? (g = Math.max(0, g - 1), h = !1) : g > 0 ? (--g, h = !1) : (h = !0, g = 0, _ = null), m = null, y({
			type: "run",
			run: null
		});
	}
	function S() {
		d !== null && (c(d), d = null);
	}
	function C() {
		f = !0, v = !1, _ = null, S();
	}
	async function w() {
		if (p) return m;
		p = !0;
		try {
			let t = (await e.get(l, { params: u }))?.data ?? null;
			return t === null ? (x(), null) : _ !== null && String(t.task_id) !== String(_) ? (g > 0 && --g, h = !1, m) : (m = t, h = !1, g = 0, _ = null, v = !1, y({
				type: "run",
				run: m
			}), m);
		} catch (e) {
			if (e?.response?.status === 404) return x(), null;
			let t = K(e);
			return y({
				type: "run_error",
				code: t
			}), (t === "permission" || t === null) && C(), m;
		} finally {
			p = !1;
		}
	}
	function T() {
		f || h || (!b() || v) && (S(), d = s(() => {
			E();
		}, U));
	}
	async function E() {
		d = null, f || (await w(), T());
	}
	async function D({ awaitRun: e = !1, taskId: t = null } = {}) {
		return S(), f = !1, h = !1, v = !!(e && t), g = e ? 5 : 0, _ = e && t ? t : null, v && (m = null, y({
			type: "run",
			run: null
		})), await E(), m;
	}
	async function O() {
		return f || !h || p || (await w(), m !== null && !b() && T()), m;
	}
	return {
		start: D,
		stop: C,
		load: w,
		resume: O,
		terminal: b,
		isIdle: () => h,
		getCurrent: () => m
	};
}
function Ne(e, { doc: t, win: n } = {}) {
	if (typeof e?.resume != "function" || typeof t?.addEventListener != "function") return () => {};
	function r() {
		t.visibilityState !== "hidden" && e.resume();
	}
	t.addEventListener("visibilitychange", r);
	let i = typeof n?.addEventListener == "function";
	return i && n.addEventListener("focus", r), () => {
		typeof t.removeEventListener == "function" && t.removeEventListener("visibilitychange", r), i && typeof n.removeEventListener == "function" && n.removeEventListener("focus", r);
	};
}
function Pe({ api: e, schemaId: t, onEvent: n } = {}) {
	let r = !1;
	async function i({ translationTypes: i, maxItems: a } = {}) {
		let o = i === void 0 ? null : me(i);
		if (i !== void 0 && o.length === 0) return {
			ok: !1,
			reason: "invalid"
		};
		if (r) return {
			ok: !1,
			reason: "pending"
		};
		r = !0;
		let s = { schemaId: t };
		try {
			let r = (await e.post("/tasks/", {
				tasktype: "ai-translation.schema-bulk",
				schema_id: t,
				plugin_parameters: {
					...o ? { translation_types: o } : {},
					max_items: G(a)
				},
				current_step: null
			}))?.data ?? null;
			return typeof n == "function" && n({
				type: "started",
				task: r
			}), {
				ok: !0,
				task: r,
				scope: s
			};
		} catch (e) {
			let t = K(e);
			return t === null ? {
				ok: !1,
				reason: "ignored",
				scope: s
			} : {
				ok: !1,
				reason: "error",
				code: t,
				scope: s
			};
		} finally {
			r = !1;
		}
	}
	return {
		start: i,
		isPending: () => r
	};
}
function Fe({ language: e, namespace: t, namespaceIsNull: n, search: r } = {}) {
	let i = typeof e == "string" ? e.trim().toLowerCase() : "", a = typeof t == "string" && t.trim() !== "" ? t.trim() : null, o = typeof r == "string" && r.trim() !== "" ? r.trim() : null;
	return {
		target_language: i,
		namespace: a,
		namespace_is_null: a === null && !!n,
		q: o
	};
}
function Ie(e, t = 100) {
	let n = Y(e?.eligible_total), r = Y(e?.missing_total), i = "eligible";
	return r === 0 ? i = "none_missing" : n === 0 && (i = "missing_not_eligible"), {
		state: i,
		eligibleTotal: n,
		missingTotal: r,
		overCap: n > G(t),
		hasMore: e?.has_more === !0
	};
}
async function Z({ api: e, language: t } = {}) {
	let n = typeof t == "string" ? t.trim().toLowerCase() : "";
	if (n === "" || n === "en") return !1;
	try {
		let t = (await e.get("plugins/ai-translation/ui/status", { params: { target_language: n } }))?.data ?? {};
		return t.available === !0 || Y(t.open_count) > 0;
	} catch {
		return !1;
	}
}
function Q(e) {
	if (e && e.error) {
		let t = e.error, n = t?.response?.status, r = t?.response?.data?.detail?.code;
		if (r === "transaction_failed" || n === 409) return { status: "rejected" };
		if (r === "outcome_unknown" || n === 503 || n === void 0) return { status: "unknown" };
		let i = K(t);
		return i === null ? { status: "ignored" } : {
			status: "error",
			code: i
		};
	}
	let t = e?.response?.data ?? {};
	return {
		status: "confirmed",
		written: Y(t.written),
		skipped: Y(t.skipped),
		invalid: Y(t.invalid),
		results: Array.isArray(t.results) ? t.results : []
	};
}
function Le(e) {
	if (!e || typeof e != "object" || !q(e.suggestion_id)) return null;
	let t = typeof e.key == "string" ? e.key : "";
	return t === "" ? null : {
		uiStringId: String(e.suggestion_id),
		namespace: typeof e.namespace == "string" && e.namespace !== "" ? e.namespace : null,
		key: t,
		codeDefault: typeof e.source_text == "string" ? e.source_text : "",
		reference: e.suggestion_id,
		value: typeof e.proposed_text == "string" ? e.proposed_text : ""
	};
}
function Re({ api: e, getFilters: t, getScopeRevision: n, getLimit: r, publishReview: i, leaveReview: a, refreshCatalog: o, canOpenReviewModal: s, onEvent: c, invalidReasonText: l, schedule: u, cancel: d } = {}) {
	let f = typeof u == "function" ? u : (e, t) => setTimeout(e, t), p = typeof d == "function" ? d : (e) => clearTimeout(e), m = null, h = null, g = !1, _ = !1, v = !1, y = null, b = 0, x = "loading", S = null, C = null, w = /* @__PURE__ */ new Map(), T = /* @__PURE__ */ new Set();
	function E(e) {
		typeof c == "function" && c(e);
	}
	function D() {
		return Fe((typeof t == "function" ? t() : {}) ?? {});
	}
	function O() {
		return G(typeof r == "function" ? r() : 100);
	}
	function k() {
		return typeof n == "function" ? n() : 0;
	}
	function A() {
		return S;
	}
	function j() {
		return typeof s == "function" && s() === !0;
	}
	function M() {
		return m !== null && (m.retire(), m.stop(), m = null, h = null, C = null, !0);
	}
	function N(t) {
		let n = !1, r = null;
		return r = Me({
			api: e,
			kind: "ui",
			targetLanguage: t,
			onEvent: (e) => {
				n || (e.type === "run" ? (C = e.run, E({
					type: "run",
					run: e.run
				}), e.run && Ce(e.run.outcome) && (r.stop(), _ && Y(e.run.generated) > 0 && (_ = !1, j() ? L() : U({
					focus: !1,
					automatic: !0
				})))) : e.type === "run_error" && E({
					type: "run_error",
					code: e.code
				}));
			},
			schedule: f,
			cancel: p
		}), {
			start: (e) => r.start(e),
			stop: () => r.stop(),
			resume: () => r.resume(),
			retire: () => {
				n = !0;
			}
		};
	}
	function P(e) {
		m !== null && h !== (typeof e == "string" ? e : "") && M() && E({
			type: "run",
			run: null
		});
	}
	function F(e) {
		let t = D().target_language;
		if (typeof e != "string" || e !== t) return null;
		if (m !== null) {
			if (h === e) return m;
			M() && E({
				type: "run",
				run: null
			});
		}
		return h = e, m = N(e);
	}
	function I(e) {
		let t = D().target_language, n = typeof e == "string" ? e : t;
		if (typeof n != "string" || n === "" || n !== t) return Promise.resolve(null);
		if (m !== null && h === n) return Promise.resolve(C);
		let r = F(n);
		return r === null ? Promise.resolve(null) : (_ = !1, r.start());
	}
	async function L() {
		let t = D(), n = O(), [r, i] = await Promise.allSettled([e.get(R, { params: {
			...t,
			limit: n
		} }), e.get(z, { params: t })]);
		return y = r.status === "fulfilled" ? Ie(r.value?.data, n) : null, b = i.status === "fulfilled" ? Y(i.value?.data?.total) : 0, x = i.status === "fulfilled" ? "ready" : "error", E({
			type: "eligibility",
			eligibility: y,
			suggestionTotal: b,
			counterState: x
		}), {
			eligibility: y,
			suggestionTotal: b,
			counterState: x
		};
	}
	async function B({ maxItems: t } = {}) {
		if (g) return {
			ok: !1,
			reason: "pending"
		};
		g = !0;
		let n = D(), r = { language: n.target_language }, i = G(t ?? O());
		try {
			let t = (await e.post("/tasks/", {
				tasktype: "ai-translation.ui-bulk",
				plugin_parameters: {
					...n,
					max_items: i
				},
				current_step: null
			}))?.data ?? null, a = F(n.target_language);
			return a === null ? (_ = !1, {
				ok: !1,
				reason: "superseded",
				task: t,
				scope: r
			}) : (_ = !0, a.stop(), a.start({
				awaitRun: !0,
				taskId: t?.id ?? null
			}), E({
				type: "started",
				task: t
			}), {
				ok: !0,
				task: t,
				scope: r
			});
		} catch (e) {
			let t = K(e);
			return t === null ? {
				ok: !1,
				reason: "ignored",
				scope: r
			} : (E({
				type: "start_error",
				code: t
			}), {
				ok: !1,
				reason: "error",
				code: t,
				scope: r
			});
		} finally {
			g = !1;
		}
	}
	function H() {
		oe(), E({ type: "review_closed" }), L();
	}
	async function U({ focus: t = !0, automatic: n = !1 } = {}) {
		let r = D(), o = k(), s;
		try {
			s = await e.get(z, { params: r });
		} catch (e) {
			return {
				ok: !1,
				reason: "error",
				code: K(e)
			};
		}
		if (k() !== o) return {
			ok: !1,
			reason: "stale"
		};
		let c = (Array.isArray(s?.data?.items) ? s.data.items : []).map(Le).filter(Boolean);
		if (c.length === 0) return S = null, typeof a == "function" && a(), E({
			type: "review_empty",
			automatic: n
		}), {
			ok: !0,
			count: 0,
			rows: [],
			drafts: [],
			total: 0
		};
		let u = c.map((e) => ({
			uiStringId: e.uiStringId,
			namespace: e.namespace,
			key: e.key,
			codeDefault: e.codeDefault
		})), d = typeof l == "function" ? l() : null, f = c.map((e) => ({
			uiStringId: e.uiStringId,
			value: w.has(e.uiStringId) ? w.get(e.uiStringId) : e.value,
			reference: e.reference,
			...T.has(e.uiStringId) ? {
				invalid: !0,
				reasonText: d
			} : {}
		})), p = Y(s?.data?.total) || c.length;
		return (typeof i != "function" || i({
			scopeRevision: o,
			rows: u,
			drafts: f,
			total: p,
			onDraftChange: W,
			onDiscard: ie,
			onClosed: H
		})) === !1 ? (S = null, {
			ok: !1,
			reason: "stale"
		}) : (S = {
			rows: u.map((e, t) => ({
				...e,
				draft: { ...f[t] }
			})),
			drafts: f,
			total: p
		}, E({
			type: "review",
			count: c.length,
			total: p,
			focus: t,
			automatic: n
		}), {
			ok: !0,
			count: c.length,
			rows: u,
			drafts: f,
			total: p
		});
	}
	function W(e, t) {
		if (!q(e)) return !1;
		let n = String(e), r = typeof t == "string" ? t : "";
		if (w.set(n, r), S) {
			let e = S.drafts.find((e) => e.uiStringId === n);
			e && (e.value = r);
			let t = S.rows.find((e) => e.uiStringId === n);
			t?.draft && (t.draft.value = r);
		}
		return !0;
	}
	function te(e) {
		if (!S) return;
		let t = /* @__PURE__ */ new Set();
		T.clear();
		for (let n of Array.isArray(e) ? e : []) n?.status === "written" || n?.status === "skipped" ? t.add(String(n.suggestion_id)) : n?.status === "invalid" && T.add(String(n.suggestion_id));
		t.size !== 0 && (t.forEach((e) => w.delete(e)), S.rows = S.rows.filter((e) => !t.has(e.uiStringId)), S.drafts = S.drafts.filter((e) => !t.has(e.uiStringId)), S.total = Math.max(0, S.total - t.size), S.rows.length === 0 && (S = null));
	}
	async function ne() {
		if (v) return { status: "blocked" };
		if (!S || S.drafts.length === 0) return { status: "empty" };
		let t = D(), n = S.drafts.map((e) => ({
			suggestion_id: e.reference,
			value: e.value
		})), r, i;
		try {
			r = await e.post(ee, {
				target_language: t.target_language,
				namespace: t.namespace,
				namespace_is_null: t.namespace_is_null,
				q: t.q,
				items: n
			}, { skipRateLimitRetry: !0 });
		} catch (e) {
			i = e;
		}
		let a = Q(i ? { error: i } : { response: r });
		if (a.status === "confirmed") {
			let e = (Array.isArray(a.results) ? a.results : []).filter((e) => e?.status === "skipped").map((e) => S.rows.find((t) => t.uiStringId === String(e.suggestion_id))?.key).filter((e) => typeof e == "string" && e !== "");
			return a.skippedKeys = e, E({
				type: "applied",
				written: a.written,
				skipped: a.skipped,
				invalid: a.invalid,
				skippedKeys: e
			}), typeof o == "function" && o(), te(a.results), U({ focus: !1 }), a;
		}
		return a.status === "unknown" ? (v = !0, E({ type: "apply_unknown" }), a) : a.status === "rejected" ? (E({ type: "apply_rejected" }), a) : (E({
			type: "apply_error",
			code: a.code
		}), a);
	}
	async function re() {
		return v = !1, await L(), S && await U({ focus: !1 }), { ok: !0 };
	}
	async function ie(t) {
		if (!q(t)) return !1;
		let n = String(t), r = D();
		try {
			await e.delete(V(t), { params: {
				target_language: r.target_language,
				namespace: r.namespace,
				namespace_is_null: r.namespace_is_null,
				q: r.q
			} });
		} catch {
			return E({
				type: "discard_error",
				uiStringId: n
			}), !1;
		}
		return w.delete(n), T.delete(n), S && (S.rows = S.rows.filter((e) => e.uiStringId !== n), S.drafts = S.drafts.filter((e) => e.uiStringId !== n), S.total = Math.max(0, S.total - 1), S.rows.length === 0 && (S = null)), E({
			type: "discarded",
			uiStringId: n
		}), !0;
	}
	function J() {
		m && m.stop();
	}
	function ae() {
		return m ? m.resume() : Promise.resolve(null);
	}
	function oe() {
		S = null, w.clear(), T.clear(), v = !1;
	}
	return {
		load: L,
		loadRun: I,
		start: B,
		setLanguage: P,
		enterReview: U,
		setDraftValue: W,
		apply: ne,
		reconcile: re,
		discard: ie,
		stop: J,
		resume: ae,
		clearReview: oe,
		blocked: () => v,
		getEligibility: () => y,
		getSuggestionTotal: () => b,
		getCounterState: () => x,
		getReview: A,
		getRun: () => C
	};
}
// ../plugins/ai-translation/frontend/PanelAction.jsx
var $ = "ai-translation", ze = /* @__PURE__ */ new Set(["status", "reference_type"]);
function Be() {
	if (typeof document > "u") return !1;
	let e = document.querySelector("style[data-plugin-owner=\"ai-translation\"][data-plugin-style=\"panel\"]");
	return !!e && e.sheet === null;
}
function Ve({ entityType: t, entityId: r, targetLanguages: i = [], eligiblePairs: o = [], sessionId: c, scopeRevision: l, canWrite: u, requestScope: d, registerDraftHandlers: f, acceptDraft: m, getCurrentEligiblePairs: g, onPresenceChanged: b, disabled: C }) {
	let { t: w } = p($), [T, E] = y(null), [D, O] = y("idle"), [k, A] = y(null), [M, P] = y(!1), F = v(!0), I = v(null), L = v(null), R = v(null);
	R.current = {
		requestScope: d,
		acceptDraft: m,
		registerDraftHandlers: f,
		getCurrentEligiblePairs: g,
		sessionId: c,
		scopeRevision: l
	};
	let z = v(null);
	z.current === null && (z.current = le({
		api: a,
		entityType: t,
		entityId: r,
		getRequestScope: () => R.current.requestScope,
		acceptDraft: (e) => R.current.acceptDraft?.(e),
		registerDraftHandlers: (e) => R.current.registerDraftHandlers?.(e),
		getEligiblePairs: () => R.current.getCurrentEligiblePairs?.() ?? [],
		getSession: () => ({
			sessionId: R.current.sessionId,
			scopeRevision: R.current.scopeRevision
		}),
		onEvent: (e) => L.current?.(e)
	}));
	let B = z.current;
	L.current = (e) => {
		F.current && (e.type === "error" ? (O(e.code === "already_running" ? "conflict" : "error"), A(e.code)) : e.type === "generated" && (O("idle"), A(null)));
	}, h(() => (F.current = !0, () => {
		F.current = !1;
	}), []), h(() => {
		let e = s($, "panel", j);
		return (!e?.ok || Be()) && P(!0), () => e?.release?.();
	}, []), h(() => {
		let e = B.registerHandlers();
		return () => {
			typeof e == "function" && e();
		};
	}, [
		B,
		c,
		l
	]), h(() => {
		let e = se(t, r);
		if (!e) return;
		let n = !1;
		return a.get(N, { params: e }).then((e) => {
			n || E(e?.data?.available === !0);
		}).catch(() => {
			n || E(!1);
		}), B.loadExistingSuggestions(), () => {
			n = !0;
		};
	}, [
		B,
		t,
		r,
		c,
		l
	]), h(() => {
		D === "error" && I.current?.focus();
	}, [D]);
	let ee = ze.has(t), V = i.length === 0, H = ee && V, U = o.length === 0, W = D === "pending", G = _(() => k ? ie[k] : null, [k]), te = async () => {
		if (W) return;
		O("pending"), A(null);
		let e = await B.generate();
		F.current && (e.ok || e.reason === "error" || e.reason === "pending" || e.reason !== "aborted" && e.reason !== "stale" && e.reason !== "ignored" && O("idle"));
	};
	if (M) return /* @__PURE__ */ x("div", {
		className: "aitr-panel",
		"data-testid": "plugin-ai-translation-panel",
		children: /* @__PURE__ */ x("div", {
			className: "aitr-styles-refused",
			role: "alert",
			"data-testid": "plugin-ai-translation-styles-refused",
			children: w("styles.refused", "The AI translation action could not be styled, so it is not shown. Manual translation still works.")
		})
	});
	let ne = T === !0;
	return !ne && D === "idle" && !G && !H ? null : /* @__PURE__ */ S("div", {
		className: "aitr-panel",
		"data-testid": "plugin-ai-translation-panel",
		children: [
			ne && /* @__PURE__ */ x(e, {
				type: "button",
				variant: "outline",
				size: "sm",
				leftIcon: "sparkles",
				className: "h-auto min-h-8 whitespace-normal font-semibold",
				"data-testid": "plugin-ai-translation-generate",
				disabled: W || V || U,
				loading: W,
				onClick: te,
				children: w("panel.action", "Translate with AI")
			}),
			H && /* @__PURE__ */ x("p", {
				className: "aitr-helper",
				"data-testid": "plugin-ai-translation-prerequisite",
				children: w("panel.prerequisite", "Enable at least two languages for this schema to translate statuses and reference types.")
			}),
			!H && !V && U && ne && /* @__PURE__ */ x("p", {
				className: "aitr-helper",
				"data-testid": "plugin-ai-translation-nothing-eligible",
				children: w("panel.nothing_eligible", "All target fields are filled or edited. Nothing to suggest.")
			}),
			W && /* @__PURE__ */ S("p", {
				className: "aitr-pending",
				role: "status",
				"aria-live": "polite",
				"data-testid": "plugin-ai-translation-pending",
				children: [/* @__PURE__ */ x(n, {
					name: "loader-circle",
					className: "aitr-spinner",
					"aria-hidden": "true"
				}), w("panel.pending", "Preparing suggestions…")]
			}),
			D === "conflict" && /* @__PURE__ */ S("div", {
				className: "aitr-notice",
				role: "status",
				"data-testid": "plugin-ai-translation-conflict",
				children: [/* @__PURE__ */ x(n, {
					name: "clock",
					"aria-hidden": "true"
				}), /* @__PURE__ */ x("span", { children: w("panel.conflict", "Suggestions for this item or its schema are already being prepared. Try again when that has finished.") })]
			}),
			D === "error" && G && /* @__PURE__ */ S("div", {
				className: "aitr-error",
				role: "alert",
				"data-testid": "plugin-ai-translation-error",
				children: [
					/* @__PURE__ */ S("p", {
						ref: I,
						tabIndex: -1,
						className: "aitr-error-title",
						"data-testid": "plugin-ai-translation-error-title",
						children: [/* @__PURE__ */ x(n, {
							name: "circle-alert",
							"aria-hidden": "true"
						}), w(G.titleKey, G.title)]
					}),
					/* @__PURE__ */ x("p", {
						className: "aitr-error-body",
						children: w(G.bodyKey, G.body)
					}),
					re(k) && /* @__PURE__ */ x(e, {
						type: "button",
						variant: "outline",
						size: "sm",
						className: "h-auto min-h-8 whitespace-normal font-semibold",
						"data-testid": "plugin-ai-translation-retry",
						onClick: te,
						children: w("error.try_again", "Try again")
					})
				]
			})
		]
	});
}
// ../plugins/ai-translation/frontend/RunStatus.jsx
var He = "ai-translation", Ue = {
	schema: {
		queued: {
			title: "Translation queued",
			body: "The run starts shortly. You can leave this page."
		},
		running: {
			title: "Translation running",
			body: "{{processed}} of {{total}} items processed. You can leave this page; the run continues."
		},
		finished: {
			title: "Last run finished",
			body: "{{generated}} suggestions created, {{skipped}} items skipped. Choose Review suggestions to check and apply them."
		},
		partial: {
			title: "Last run partly finished",
			body: "{{generated}} suggestions created; {{failed}} items could not be translated. Review the created suggestions, then start again to retry the rest."
		},
		provider_stop: {
			title: "Last run stopped",
			body: "The AI service was unavailable after {{processed}} of {{total}} items. {{generated}} suggestions created before that are kept. Try again later."
		},
		cancelled: {
			title: "Last run cancelled",
			body: "Cancelled after {{processed}} of {{total}} items. {{generated}} suggestions created before cancelling are kept."
		},
		failed: {
			title: "Last run failed",
			body: "The run stopped unexpectedly. Suggestions created before that are kept. Open the task details for the log, or start again."
		}
	},
	admin: {
		queued: {
			title: "Translation queued",
			body: "The run starts shortly. You can change the filter or leave this page; the run continues."
		},
		running: {
			title: "Translating {{language}}",
			body: "{{processed}} of {{total}} texts processed. You can change the filter or leave this page; the run continues."
		},
		finished: {
			title: "Last run finished",
			body: "{{generated}} suggestions created, {{skipped}} texts skipped. Review them before they are saved."
		},
		partial: {
			title: "Last run partly finished",
			body: "{{generated}} suggestions created; {{failed}} texts could not be translated. Start again to retry the rest."
		},
		provider_stop: {
			title: "Last run stopped",
			body: "The AI service was unavailable after {{processed}} of {{total}} texts. {{generated}} suggestions created before that are kept. Try again later."
		},
		cancelled: {
			title: "Last run cancelled",
			body: "Cancelled after {{processed}} of {{total}} texts. {{generated}} suggestions created before cancelling are kept."
		},
		failed: {
			title: "Last run failed",
			body: "The run stopped unexpectedly. Suggestions created before that are kept. Open the task details for the log, or start again."
		}
	}
}, We = {
	waiting_worker: {
		title: "Waiting for a worker",
		body: "The run has not started after 2 minutes. It starts as soon as a worker is free, and nothing is lost while it waits. If it keeps waiting, ask an administrator to check the worker."
	},
	stalled: {
		title: "No progress for over 2 minutes",
		body: "The AI service may be slow, or the worker may have stopped. Suggestions created so far are kept. If nothing changes, ask an administrator to check the task."
	}
};
function Ge(e, t) {
	return {
		processed: e.processed,
		total: e.total ?? e.processed,
		generated: e.generated,
		skipped: e.skipped,
		failed: e.failed,
		language: t
	};
}
var Ke = /* @__PURE__ */ new Set([
	"partial",
	"provider_stop",
	"failed"
]);
function qe({ run: t, surface: r = "schema", languageName: i = "", openCount: a = null, onDismiss: o = null, startedAtMs: s = null, pendingTaskId: d = null, hasRunRow: f = !0 }) {
	let { t: m } = p(He), g = l("tasks", "read"), _ = u(), b = Ee(t), w = Ue[r] ?? Ue.schema, T = w[b.key] ?? w.running, E = r === "admin" ? "admin.run" : "schema.run", D = Ge(b, i), O = c(m(`${E}.${b.key}.title`, T.title), D), k = r === "schema" && a === 0 && b.generated > 0 && (b.key === "finished" || b.key === "partial") ? c(m("schema.run.reviewed.body", "{{generated}} suggestions created. All of them have been reviewed."), D) : c(m(`${E}.${b.key}.body`, T.body), D), A = m("run.dismiss", "Hide this result"), j = v(null), M = v(0), N = v(0), P = v(null), F = b.taskId ?? null;
	j.current === F ? P.current !== b.processed && (P.current = b.processed, N.current = Date.now()) : (j.current = F, M.current = Date.now(), N.current = Date.now(), P.current = b.processed);
	let I = Date.parse(b.startedAt), L = Number.isFinite(I) ? I : Number.isFinite(s) ? s : M.current, R = N.current, [, z] = y(0), B = De({
		view: b,
		hasRunRow: f,
		queuedSinceMs: L,
		lastProgressAtMs: R,
		nowMs: Date.now()
	});
	h(() => {
		if (b.key !== "queued" && b.key !== "running") return;
		let e = b.key === "queued" && (f !== !0 || b.processed === 0), t = [];
		if (e && Number.isFinite(L) && t.push(L + te), (b.key === "running" || b.key === "queued" && b.processed > 0) && Number.isFinite(R) && t.push(R + te), t.length === 0) return;
		let n = Math.min(...t), r = Math.max(0, n - Date.now()) + 50, i = setTimeout(() => z((e) => e + 1), r);
		return () => clearTimeout(i);
	}, [
		b.key,
		b.processed,
		b.taskId,
		f,
		L,
		R
	]);
	let ee = b.tone === "error" ? "aitr-run-title aitr-run-title-error" : "aitr-run-title", V = b.spins ? "aitr-run-icon aitr-run-icon-spin" : "aitr-run-icon", H = B ? We[B] : null, U = B === "waiting_worker" ? "run.waiting_worker" : "run.stalled", W = b.taskId ?? d ?? null;
	return /* @__PURE__ */ S("div", {
		className: "aitr-run",
		"data-testid": `plugin-ai-translation-run-${r}`,
		children: [
			/* @__PURE__ */ S("div", {
				className: "aitr-run-head",
				children: [/* @__PURE__ */ S("p", {
					className: ee,
					role: "status",
					"aria-live": "polite",
					children: [/* @__PURE__ */ x(n, {
						name: b.icon,
						className: V,
						"aria-hidden": "true"
					}), O]
				}), b.key === "finished" && o && /* @__PURE__ */ x(e, {
					type: "button",
					variant: "ghost",
					size: "sm",
					className: "h-8 w-8",
					leftIcon: "x",
					"aria-label": A,
					title: A,
					"data-testid": `plugin-ai-translation-run-dismiss-${r}`,
					onClick: o
				})]
			}),
			/* @__PURE__ */ x("p", {
				className: "aitr-run-body",
				children: k
			}),
			b.determinate && (b.key === "running" || b.key === "queued") && /* @__PURE__ */ x("div", {
				className: "aitr-run-bar",
				role: "progressbar",
				"aria-valuenow": b.processed,
				"aria-valuemin": 0,
				"aria-valuemax": b.total,
				"data-testid": `plugin-ai-translation-run-bar-${r}`,
				children: /* @__PURE__ */ x("span", {
					className: "aitr-run-bar-fill",
					style: { width: `${Math.min(100, Math.round(b.processed / b.total * 100))}%` }
				})
			}),
			b.indeterminate && /* @__PURE__ */ x("div", {
				className: "aitr-run-bar",
				role: "progressbar",
				"aria-label": O,
				"data-testid": `plugin-ai-translation-run-bar-indeterminate-${r}`,
				children: /* @__PURE__ */ x("span", { className: "aitr-run-bar-indeterminate" })
			}),
			H && /* @__PURE__ */ S("div", {
				className: "aitr-run-hint",
				role: "status",
				"data-testid": `plugin-ai-translation-run-hint-${r}`,
				children: [
					/* @__PURE__ */ S("p", {
						className: "aitr-run-hint-title",
						children: [/* @__PURE__ */ x(n, {
							name: "clock",
							"aria-hidden": "true"
						}), m(`${U}.title`, H.title)]
					}),
					/* @__PURE__ */ x("p", {
						className: "aitr-run-hint-body",
						children: m(`${U}.body`, H.body)
					}),
					W !== null && g && /* @__PURE__ */ x(C, {
						className: "aitr-run-link",
						to: `/tasks/${W}`,
						"data-testid": `plugin-ai-translation-run-hint-link-${r}`,
						children: m("run.task_link", "Open task details")
					})
				]
			}),
			b.startedAt && /* @__PURE__ */ x("p", {
				className: "aitr-run-started",
				children: c(m("run.started", "Started {{datetime}}"), { datetime: _(b.startedAt) })
			}),
			b.taskId && g && Ke.has(b.key) && /* @__PURE__ */ x(C, {
				className: "aitr-run-link",
				to: `/tasks/${b.taskId}`,
				"data-testid": `plugin-ai-translation-task-link-${r}`,
				children: m("run.task_link", "Open task details")
			})
		]
	});
}
// ../plugins/ai-translation/frontend/SchemaReview.jsx
var Je = "ai-translation", Ye = {
	object_type: "ObjectType",
	object_type_attribute: "Attribute",
	select_option: "Select option",
	object_value: "Value",
	status: "Status",
	reference_type: "Reference type"
}, Xe = {
	object_type: ["object-types"],
	object_type_attribute: ["object-type-attributes"],
	select_option: ["object-type-attributes"],
	object_value: ["objects"],
	status: ["statuses"],
	reference_type: ["reference-types"]
};
function Ze(e) {
	return {
		translation_type: e.translation_type,
		entity_id: e.entity_id
	};
}
function Qe({ item: e }) {
	let { t } = p(Je), n = d(e.object_id ?? void 0), r = f(e.object_id ? void 0 : e.object_type_id ?? void 0), i = t(`review.type.${e.translation_type}`, Ye[e.translation_type] ?? e.translation_type);
	return e.object_id ? /* @__PURE__ */ S("span", {
		className: "aitr-review-owner",
		children: [/* @__PURE__ */ x(C, {
			to: `/browse/objects/${e.object_id}`,
			className: "aitr-review-link",
			children: n.data?.name ?? t("review.object", "Object")
		}), /* @__PURE__ */ x("span", {
			className: "aitr-review-type",
			children: i
		})]
	}) : e.object_type_id ? /* @__PURE__ */ S("span", {
		className: "aitr-review-owner",
		children: [/* @__PURE__ */ x(C, {
			to: `/browse/object-types/${e.object_type_id}`,
			className: "aitr-review-link",
			children: r.data?.name ?? t("review.type.object_type", "ObjectType")
		}), /* @__PURE__ */ x("span", {
			className: "aitr-review-type",
			children: i
		})]
	}) : /* @__PURE__ */ x("span", {
		className: "aitr-review-owner",
		children: /* @__PURE__ */ x("span", {
			className: "aitr-review-type",
			children: i
		})
	});
}
function $e({ open: t, onClose: n, schemaId: r, openCount: s, onChanged: l }) {
	let { t: u } = p(Je), d = w(), f = v(null), _ = v(null), C = v(null), T = v(!0), E = v(null), D = g(), O = g(), [k, A] = y(null), [j, N] = y(!1), [P, F] = y({}), [I, L] = y({}), [R, z] = y(!1), [B, ee] = y(null), [V, H] = y({}), [U, W] = y(!1);
	h(() => (T.current = !0, () => {
		T.current = !1;
	}), []);
	let G = m(async () => {
		if (r) {
			W(!1);
			try {
				let e = await a.get(fe, { params: { schema_id: r } });
				if (!T.current) return;
				let t = e?.data?.items ?? [];
				A(t), N(e?.data?.has_more === !0), L((e) => {
					let n = { ...e };
					for (let e of t) e.suggestion_id in n || (n[e.suggestion_id] = e.proposed_text ?? "");
					return n;
				});
			} catch {
				if (!T.current) return;
				A(null), W(!0);
			}
		}
	}, [r]);
	h(() => {
		let e = f.current;
		e && (t ? (e.open || e.showModal(), _.current?.focus()) : e.open && e.close());
	}, [t]), h(() => {
		t || (A(null), N(!1), F({}), L({}), ee(null), H({}), W(!1), z(!1), E.current = null);
	}, [t, r]), h(() => {
		t && r && G();
	}, [
		t,
		r,
		G
	]), h(() => {
		if (R) return;
		let e = E.current;
		if (!e) return;
		if (E.current = null, e.kind === "outcome") {
			C.current?.focus();
			return;
		}
		let t = f.current;
		if (e.kind === "discard") {
			let n = typeof CSS < "u" && CSS.escape ? CSS.escape(e.id) : String(e.id);
			t?.querySelector(`[data-suggestion-id="${n}"] [data-testid="plugin-ai-translation-review-discard"]`)?.focus();
			return;
		}
		let n = t ? t.querySelectorAll(".aitr-dialog-target input") : [];
		n.length === 0 ? _.current?.focus() : n[Math.min(e.index, n.length - 1)]?.focus();
	}, [
		R,
		k,
		B
	]);
	let te = (e) => P[e.suggestion_id] ?? e.proposed_text ?? "", ne = (e) => e.can_update === !0 && I[e.suggestion_id] !== void 0 && te(e) !== I[e.suggestion_id], re = (k ?? []).filter((e) => ne(e)), ie = async () => {
		let e = re.length;
		if (e === 0) {
			n?.();
			return;
		}
		let t = typeof document < "u" ? document.activeElement : null, r = await o({
			danger: !0,
			title: u("review.dirty.title", "Close without applying?"),
			message: c(u(e === 1 ? "review.dirty.body.one" : "review.dirty.body.other", e === 1 ? "You edited {{count}} suggestion that is not applied yet. If you close now, the edit is lost. The suggestion stays open for review." : "You edited {{count}} suggestions that are not applied yet. If you close now, the edits are lost. The suggestions stay open for review."), { count: e }),
			confirmLabel: u("review.dirty.confirm", "Close and lose edits"),
			cancelLabel: u("review.dirty.cancel", "Keep reviewing")
		});
		T.current && (r ? (F({}), L({}), H({}), n?.()) : t?.focus?.());
	}, K = async (e, { all: t = !1 } = {}) => {
		let n = /* @__PURE__ */ new Map();
		for (let t of e) {
			let e = te(t).trim();
			if (!e) continue;
			let r = `${t.translation_type}:${t.entity_id}`;
			n.has(r) || n.set(r, {
				item: t,
				entries: []
			}), n.get(r).entries.push({
				suggestion_id: t.suggestion_id,
				value: e
			});
		}
		if (n.size === 0) return;
		let r = k ? k.findIndex((t) => t.suggestion_id === e[0]?.suggestion_id) : 0;
		z(!0), ee(null), E.current = t ? { kind: "outcome" } : {
			kind: "row",
			index: Math.max(r, 0)
		};
		let i = 0, o = 0, s = 0;
		for (let { item: e, entries: t } of n.values()) try {
			let n = await a.post(`${M}/data/apply`, { items: t }, { params: Ze(e) }), r = n?.data?.written ?? 0;
			i += r;
			let c = Xe[e.translation_type];
			r > 0 && (d.invalidateQueries({ queryKey: ["translations", {
				translationType: e.translation_type,
				entityId: e.entity_id
			}] }), c && d.invalidateQueries({ queryKey: c })), o += n?.data?.skipped ?? 0, s += n?.data?.invalid ?? 0;
		} catch {
			s += t.length;
		}
		T.current && (ee({
			written: i,
			skipped: o,
			failed: s
		}), await G(), T.current && (z(!1), l?.()));
	}, q = async (e) => {
		let t = k ? k.findIndex((t) => t.suggestion_id === e.suggestion_id) : 0;
		z(!0), ee(null), H((t) => {
			if (!(e.suggestion_id in t)) return t;
			let n = { ...t };
			return delete n[e.suggestion_id], n;
		}), E.current = {
			kind: "row",
			index: Math.max(t, 0)
		};
		let n = !0;
		try {
			await a.delete(`${M}/data/suggestions/${e.suggestion_id}`, { params: Ze(e) });
		} catch {
			n = !1;
		}
		T.current && (n ? await G() : (H((t) => ({
			...t,
			[e.suggestion_id]: !0
		})), E.current = {
			kind: "discard",
			id: e.suggestion_id
		}), T.current && (z(!1), l?.()));
	}, J = (k ?? []).filter((e) => e.can_update), ae = s ?? J.length, oe = k !== null && k.length === 0 && !j && !U && !R;
	return /* @__PURE__ */ S("dialog", {
		ref: f,
		className: "aitr-dialog",
		"data-testid": "plugin-ai-translation-review-dialog",
		"aria-labelledby": D,
		"aria-describedby": O,
		onCancel: (e) => {
			e.preventDefault(), ie();
		},
		children: [
			/* @__PURE__ */ S("div", {
				className: "aitr-dialog-header",
				children: [/* @__PURE__ */ S("div", {
					className: "aitr-dialog-heading",
					children: [/* @__PURE__ */ x("h2", {
						id: D,
						ref: _,
						tabIndex: -1,
						className: "aitr-dialog-title",
						children: u("review.dialog_title", "Review suggestions")
					}), /* @__PURE__ */ x("p", {
						id: O,
						className: "aitr-dialog-hint",
						children: u("review.dialog_hint", "Edit a suggestion if needed, then apply it. Nothing is saved before that.")
					})]
				}), /* @__PURE__ */ x(e, {
					type: "button",
					variant: "ghost",
					size: "sm",
					className: "h-8 w-8",
					leftIcon: "x",
					"aria-label": u("review.close_label", "Close review"),
					title: u("review.close_label", "Close review"),
					onClick: () => void ie()
				})]
			}),
			/* @__PURE__ */ S("div", {
				className: "aitr-dialog-toolbar",
				children: [
					/* @__PURE__ */ x("p", {
						className: "aitr-dialog-count",
						children: ae === 1 ? u("schema.open_count.one", "{{count}} suggestion is waiting for review in this schema.", { count: ae }) : u("schema.open_count.other", "{{count}} suggestions are waiting for review in this schema.", { count: ae })
					}),
					J.length > 1 && /* @__PURE__ */ x(e, {
						type: "button",
						variant: "primary",
						size: "sm",
						"data-testid": "plugin-ai-translation-review-apply-all",
						disabled: R,
						loading: R,
						onClick: () => K(J, { all: !0 }),
						children: c(u("review.apply_all", "Apply all {{count}}"), { count: J.length })
					}),
					B && /* @__PURE__ */ x("p", {
						className: "aitr-review-outcome",
						role: "status",
						tabIndex: -1,
						ref: C,
						"data-testid": "plugin-ai-translation-review-outcome",
						children: c(u("review.outcome", "{{written}} saved, {{skipped}} skipped because a translation already exists, {{failed}} not saved."), B)
					})
				]
			}),
			/* @__PURE__ */ S("div", {
				className: "aitr-dialog-body",
				children: [
					k === null && !U && /* @__PURE__ */ x("p", {
						className: "aitr-dialog-state",
						role: "status",
						children: u("review.loading", "Loading suggestions…")
					}),
					U && /* @__PURE__ */ S("div", {
						className: "aitr-dialog-state",
						role: "alert",
						children: [
							/* @__PURE__ */ x("p", {
								className: "aitr-dialog-state-title",
								children: u("review.load_error.title", "Suggestions could not be loaded")
							}),
							/* @__PURE__ */ x("p", {
								className: "aitr-dialog-state-body",
								children: u("review.load_error.body", "Nothing was changed. Try again, or close this window and open it later.")
							}),
							/* @__PURE__ */ x(e, {
								type: "button",
								variant: "outline",
								size: "sm",
								onClick: () => void G(),
								children: u("error.try_again", "Try again")
							})
						]
					}),
					k !== null && k.length > 0 && /* @__PURE__ */ S(b, { children: [/* @__PURE__ */ S("div", {
						className: "aitr-dialog-heads",
						children: [/* @__PURE__ */ x("span", { children: u("review.column.source", "Original") }), /* @__PURE__ */ x("span", { children: u("review.column.target", "Suggestion") })]
					}), /* @__PURE__ */ x("ul", {
						className: "aitr-dialog-list",
						children: k.map((t) => /* @__PURE__ */ S("li", {
							className: "aitr-dialog-segment",
							"data-suggestion-id": t.suggestion_id,
							"data-testid": "plugin-ai-translation-review-row",
							children: [
								/* @__PURE__ */ x("div", {
									className: "aitr-dialog-context",
									children: /* @__PURE__ */ x(Qe, { item: t })
								}),
								/* @__PURE__ */ x("div", {
									className: "aitr-dialog-source",
									children: t.source_text
								}),
								/* @__PURE__ */ S("div", {
									className: "aitr-dialog-target",
									children: [
										/* @__PURE__ */ S("div", {
											className: "aitr-dialog-target-line",
											children: [/* @__PURE__ */ x("span", {
												className: "aitr-review-lang",
												children: t.language_code.toUpperCase()
											}), t.can_update ? /* @__PURE__ */ x(i, {
												"aria-label": c(u("review.value_label", "Translation ({{language}})"), { language: t.language_code.toUpperCase() }),
												className: "aitr-review-input",
												value: te(t),
												disabled: R,
												onChange: (e) => F((n) => ({
													...n,
													[t.suggestion_id]: e.target.value
												}))
											}) : /* @__PURE__ */ x("span", {
												className: "aitr-dialog-value",
												"data-testid": `plugin-ai-translation-review-value-${t.suggestion_id}`,
												children: te(t)
											})]
										}),
										!t.can_update && /* @__PURE__ */ x("p", {
											className: "aitr-dialog-note",
											children: u("review.no_permission", "You can view this suggestion but not apply or discard it.")
										}),
										V[t.suggestion_id] && /* @__PURE__ */ x("p", {
											className: "aitr-dialog-row-error",
											role: "alert",
											"data-testid": `plugin-ai-translation-review-discard-failed-${t.suggestion_id}`,
											children: u("review.discard_failed", "The suggestion was not discarded. Try again.")
										})
									]
								}),
								/* @__PURE__ */ x("div", {
									className: "aitr-dialog-edited",
									children: ne(t) && /* @__PURE__ */ x("span", {
										className: "aitr-review-edited",
										children: u("review.edited", "Edited")
									})
								}),
								t.can_update && /* @__PURE__ */ S("div", {
									className: "aitr-dialog-actions",
									children: [/* @__PURE__ */ x(e, {
										type: "button",
										variant: "ghost",
										size: "sm",
										"data-testid": "plugin-ai-translation-review-discard",
										disabled: R,
										onClick: () => q(t),
										children: u("review.discard", "Discard suggestion")
									}), /* @__PURE__ */ x(e, {
										type: "button",
										variant: "outline",
										size: "sm",
										leftIcon: "check",
										"data-testid": "plugin-ai-translation-review-apply",
										disabled: R || !te(t).trim(),
										onClick: () => K([t]),
										children: u("review.apply", "Apply")
									})]
								})
							]
						}, t.suggestion_id))
					})] }),
					oe && /* @__PURE__ */ S("div", {
						className: "aitr-dialog-state",
						children: [/* @__PURE__ */ x("p", {
							className: "aitr-dialog-state-title",
							children: u("review.empty.title", "Nothing left to review")
						}), /* @__PURE__ */ x("p", {
							className: "aitr-dialog-state-body",
							children: u("review.empty.body", "Every suggestion in this schema is applied or discarded. Start a new run to get more.")
						})]
					})
				]
			}),
			/* @__PURE__ */ S("div", {
				className: "aitr-dialog-footer",
				children: [/* @__PURE__ */ x("div", {
					className: "aitr-dialog-more",
					children: j && /* @__PURE__ */ x("p", {
						className: "aitr-helper",
						"data-testid": "plugin-ai-translation-review-more",
						children: u("review.more", "More suggestions are waiting. They appear in this list as you apply or discard these.")
					})
				}), /* @__PURE__ */ x(e, {
					type: "button",
					variant: "outline",
					size: "sm",
					onClick: () => void ie(),
					children: u("review.close", "Close")
				})]
			})
		]
	});
}
// ../plugins/ai-translation/frontend/schema.css?inline
var et = ".aitr-schema{flex-direction:column;gap:16px;min-width:0;display:flex}.aitr-schema .aitr-intro{max-width:65ch;color:hsl(var(--muted-foreground));margin:0;font-size:14px;line-height:20px}.aitr-schema .aitr-open-count{color:hsl(var(--foreground));overflow-wrap:anywhere;margin:0;font-size:14px;line-height:20px}.aitr-schema .aitr-helper{color:hsl(var(--muted-foreground));overflow-wrap:anywhere;margin:0;font-size:12px;line-height:16px}.aitr-schema .aitr-empty{border:1px solid hsl(var(--border));background:hsl(var(--card));border-radius:8px;flex-direction:column;gap:4px;padding:16px;display:flex}.aitr-schema .aitr-empty-title{color:hsl(var(--foreground));margin:0;font-size:14px;font-weight:600;line-height:20px}.aitr-schema .aitr-empty-body{color:hsl(var(--muted-foreground));margin:0;font-size:14px;line-height:20px}.aitr-schema .aitr-actions{flex-direction:column;align-items:flex-start;gap:8px;display:flex}.aitr-schema .aitr-kinds{border:0;flex-direction:column;gap:8px;min-width:0;margin:0;padding:0;display:flex}.aitr-schema .aitr-kinds-legend{color:hsl(var(--foreground));margin:0 0 8px;padding:0;font-size:14px;font-weight:600;line-height:20px}.aitr-schema .aitr-kinds-grid{grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:8px 16px;display:grid}.aitr-schema .aitr-missing{color:hsl(var(--foreground));overflow-wrap:anywhere;margin:0;font-size:14px;line-height:20px}.aitr-schema .aitr-missing-stale{color:hsl(var(--muted-foreground))}.aitr-schema .aitr-limit-row{flex-wrap:wrap;align-items:center;gap:8px;display:flex}.aitr-schema .aitr-limit-label{color:hsl(var(--foreground));font-size:14px;font-weight:500;line-height:20px}.aitr-schema .aitr-notice{border:1px solid hsl(var(--border));background:hsl(var(--muted));color:hsl(var(--foreground));border-radius:8px;align-items:flex-start;gap:8px;padding:16px;font-size:14px;line-height:20px;display:flex}.aitr-schema .aitr-notice svg{flex:none;width:16px;height:16px}.aitr-schema .aitr-notice span{overflow-wrap:anywhere;min-width:0}.aitr-schema .aitr-error{border:1px solid hsl(var(--destructive) / .3);background:hsl(var(--destructive) / .1);border-radius:8px;flex-direction:column;gap:8px;padding:16px;display:flex}.aitr-schema .aitr-error-title{color:#b91c1c;outline:none;align-items:center;gap:8px;margin:0;font-size:14px;font-weight:600;line-height:20px;display:flex}.dark .aitr-schema .aitr-error-title{color:#f87171}.aitr-schema .aitr-error-title svg{flex:none;width:16px;height:16px}.aitr-schema .aitr-error-body{color:hsl(var(--foreground));overflow-wrap:anywhere;margin:0;font-size:14px;line-height:20px}.aitr-schema .aitr-styles-refused{border:1px solid hsl(var(--border));background:hsl(var(--muted));color:hsl(var(--foreground));border-radius:8px;padding:16px;font-size:14px;line-height:20px}.aitr-schema .aitr-run{border:1px solid hsl(var(--border));background:hsl(var(--card));border-radius:8px;flex-direction:column;gap:8px;padding:16px;display:flex}.aitr-schema .aitr-run-head{justify-content:space-between;align-items:flex-start;gap:8px;display:flex}.aitr-schema .aitr-run-head>button{flex:none}.aitr-schema .aitr-run-title{min-width:0;color:hsl(var(--foreground));overflow-wrap:anywhere;align-items:center;gap:8px;margin:0;font-size:14px;font-weight:600;line-height:20px;display:flex}.aitr-schema .aitr-run-title-error{color:#b91c1c}.dark .aitr-schema .aitr-run-title-error{color:#f87171}.aitr-schema .aitr-run-icon{flex:none;width:16px;height:16px}.aitr-schema .aitr-run-body{color:hsl(var(--foreground));overflow-wrap:anywhere;margin:0;font-size:14px;line-height:20px}.aitr-schema .aitr-run-bar{background:hsl(var(--muted));border-radius:9999px;width:180px;max-width:100%;height:6px;overflow:hidden}.aitr-schema .aitr-run-bar-fill{background:hsl(var(--primary));height:100%;display:block}.aitr-schema .aitr-run-bar-indeterminate{background:hsl(var(--primary));width:25%;height:100%;display:block}@media (prefers-reduced-motion:no-preference){.aitr-schema .aitr-run-bar-indeterminate{animation:1.5s ease-in-out infinite aitr-schema-indeterminate}}@media (prefers-reduced-motion:reduce){.aitr-schema .aitr-run-bar-indeterminate{background:hsl(var(--muted-foreground) / .3);width:100%}}@keyframes aitr-schema-indeterminate{0%{transform:translate(-100%)}to{transform:translate(400%)}}.aitr-schema .aitr-run-hint{border-top:1px solid hsl(var(--border));flex-direction:column;gap:4px;padding:8px 0 0;display:flex}.aitr-schema .aitr-run-hint-title{color:hsl(var(--foreground));align-items:center;gap:8px;margin:0;font-size:14px;font-weight:600;line-height:20px;display:flex}.aitr-schema .aitr-run-hint-title svg{flex:none;width:16px;height:16px}.aitr-schema .aitr-run-hint-body{color:hsl(var(--foreground));overflow-wrap:anywhere;margin:0;font-size:14px;font-weight:400;line-height:20px}.aitr-schema .aitr-run-started{color:hsl(var(--muted-foreground));margin:0;font-size:12px;line-height:16px}.aitr-schema .aitr-run-link{color:hsl(var(--primary));align-self:flex-start;font-size:14px;line-height:20px}.aitr-schema .aitr-run-link:focus-visible{outline:2px solid hsl(var(--ring));outline-offset:2px}@media (prefers-reduced-motion:no-preference){.aitr-schema .aitr-run-icon-spin{animation:1s linear infinite aitr-schema-spin}}@keyframes aitr-schema-spin{0%{transform:rotate(0)}to{transform:rotate(360deg)}}@media (width<=640px){.aitr-schema .aitr-actions{align-items:stretch}.aitr-schema .aitr-limit-row>button{flex:100%}}.aitr-schema .aitr-review-entry{flex-wrap:wrap;align-items:center;gap:8px 16px;display:flex}.aitr-schema .aitr-review-entry .aitr-open-count{flex:auto}@media (width<=640px){.aitr-schema .aitr-review-entry{flex-direction:column;align-items:stretch}.aitr-schema .aitr-review-entry>button{width:100%}}.aitr-schema .aitr-review-outcome{color:hsl(var(--foreground));outline:none;margin:0;font-size:14px;line-height:20px}.aitr-schema .aitr-review-owner{flex-direction:column;min-width:0;display:flex}.aitr-schema .aitr-review-link{color:hsl(var(--primary));overflow-wrap:anywhere}.aitr-schema .aitr-review-link:hover{text-decoration:underline}.aitr-schema .aitr-review-link:focus-visible{outline:2px solid hsl(var(--ring));outline-offset:2px}.aitr-schema .aitr-review-type{color:hsl(var(--muted-foreground));font-size:12px;line-height:16px}.aitr-schema .aitr-review-lang{color:hsl(var(--muted-foreground));font-size:12px;font-weight:600;line-height:16px}.aitr-schema .aitr-review-input{flex:auto;min-width:0}.aitr-schema .aitr-review-edited{color:hsl(var(--muted-foreground));font-size:12px;line-height:16px}.aitr-schema .aitr-dialog{background:hsl(var(--popover));width:min(960px,100vw - 32px);max-height:min(85vh,800px);color:hsl(var(--popover-foreground));border:1px solid hsl(var(--border));border-radius:var(--radius);opacity:0;transition:opacity .15s ease-out, transform .15s ease-out, display .15s allow-discrete, overlay .15s allow-discrete;margin:0;padding:0;position:fixed;top:50%;left:50%;overflow:hidden;transform:translate(-50%,-50%)scale(.95);box-shadow:0 20px 25px -5px #0000001a,0 8px 10px -6px #0000001a}.aitr-schema .aitr-dialog[open]{opacity:1;flex-direction:column;display:flex;transform:translate(-50%,-50%)scale(1)}@starting-style{.aitr-schema .aitr-dialog[open]{opacity:0;transform:translate(-50%,-50%)scale(.95)}}.aitr-schema .aitr-dialog::backdrop{-webkit-backdrop-filter:blur(2px);backdrop-filter:blur(2px);transition:opacity .15s ease-out, display .15s allow-discrete, overlay .15s allow-discrete;background:#0000004d}@media (prefers-reduced-motion:reduce){.aitr-schema .aitr-dialog{transition:none}}.aitr-schema .aitr-dialog-header{flex:none;justify-content:space-between;align-items:flex-start;gap:8px;padding:24px 24px 16px;display:flex}.aitr-schema .aitr-dialog-header>button{flex:none}.aitr-schema .aitr-dialog-heading{min-width:0}.aitr-schema .aitr-dialog-title{color:hsl(var(--foreground));outline:none;margin:0;font-size:18px;font-weight:600;line-height:28px}.aitr-schema .aitr-dialog-hint{color:hsl(var(--muted-foreground));overflow-wrap:anywhere;margin:4px 0 0;font-size:14px;line-height:20px}.aitr-schema .aitr-dialog-toolbar{border-bottom:1px solid hsl(var(--border));flex-wrap:wrap;flex:none;justify-content:space-between;align-items:center;gap:8px;padding:0 24px 16px;display:flex}.aitr-schema .aitr-dialog-count{color:hsl(var(--foreground));overflow-wrap:anywhere;margin:0;font-size:14px;line-height:20px}.aitr-schema .aitr-dialog-toolbar .aitr-review-outcome{flex:100%}.aitr-schema .aitr-dialog-body{overscroll-behavior:contain;flex:auto;min-height:0;overflow-y:auto}.aitr-schema .aitr-dialog-heads{z-index:1;border-bottom:1px solid hsl(var(--border));background:hsl(var(--popover));color:hsl(var(--muted-foreground));grid-template-columns:minmax(0,2fr) minmax(0,3fr);column-gap:16px;padding:8px 24px;font-size:12px;font-weight:600;line-height:16px;display:grid;position:sticky;top:0}.aitr-schema .aitr-dialog-list{flex-direction:column;margin:0;padding:0;list-style:none;display:flex}.aitr-schema .aitr-dialog-segment{grid-template-columns:minmax(0,2fr) minmax(0,3fr);gap:8px 16px;padding:16px 24px;font-size:14px;line-height:20px;display:grid}.aitr-schema .aitr-dialog-segment+.aitr-dialog-segment{border-top:1px solid hsl(var(--border))}.aitr-schema .aitr-dialog-context{grid-area:1/1;min-width:0}.aitr-schema .aitr-dialog-source{min-width:0;color:hsl(var(--foreground));overflow-wrap:anywhere;grid-area:2/1}.aitr-schema .aitr-dialog-target{grid-area:2/2;min-width:0}.aitr-schema .aitr-dialog-edited{grid-area:1/2;place-self:start end}.aitr-schema .aitr-dialog-actions{flex-wrap:wrap;grid-area:3/2;justify-content:flex-end;align-items:center;gap:8px;display:flex}.aitr-schema .aitr-dialog-target-line{align-items:center;gap:8px;min-width:0;display:flex}.aitr-schema .aitr-dialog-target-line .aitr-review-lang{text-transform:uppercase;flex:none;min-width:24px}.aitr-schema .aitr-dialog-value{min-width:0;color:hsl(var(--foreground));overflow-wrap:anywhere;font-size:14px;line-height:20px}.aitr-schema .aitr-dialog-note{color:hsl(var(--muted-foreground));margin:4px 0 0;font-size:12px;line-height:16px}.aitr-schema .aitr-dialog-row-error{color:#b91c1c;overflow-wrap:anywhere;margin:4px 0 0;font-size:12px;line-height:16px}.dark .aitr-schema .aitr-dialog-row-error{color:#f87171}.aitr-schema .aitr-dialog-footer{border-top:1px solid hsl(var(--border));flex:none;justify-content:space-between;align-items:center;gap:8px;padding:16px 24px;display:flex}.aitr-schema .aitr-dialog-footer>button{flex:none}.aitr-schema .aitr-dialog-more{min-width:0}.aitr-schema .aitr-dialog-state{color:hsl(var(--muted-foreground));margin:0;padding:24px;font-size:14px;line-height:20px}.aitr-schema .aitr-dialog-state-title{color:hsl(var(--foreground));margin:0 0 4px;font-size:14px;font-weight:600}.aitr-schema .aitr-dialog-state-body{color:hsl(var(--muted-foreground));overflow-wrap:anywhere;margin:0 0 8px}@media (width<=752px){.aitr-schema .aitr-dialog-heads{display:none}.aitr-schema .aitr-dialog-segment{grid-template-columns:minmax(0,1fr)}.aitr-schema .aitr-dialog-context,.aitr-schema .aitr-dialog-source,.aitr-schema .aitr-dialog-target,.aitr-schema .aitr-dialog-edited,.aitr-schema .aitr-dialog-actions{grid-area:auto/1}.aitr-schema .aitr-dialog-edited{justify-self:start}.aitr-schema .aitr-dialog-actions{justify-content:flex-start}.aitr-schema .aitr-dialog-toolbar>button{width:100%}}", tt = "ai-translation";
function nt() {
	if (typeof document > "u") return !1;
	let e = document.querySelector("style[data-plugin-owner=\"ai-translation\"][data-plugin-style=\"schema\"]");
	return !!e && e.sheet === null;
}
function rt({ schema: i }) {
	let { t: l } = p(tt), u = i?.id ?? null, d = i?.default_language_code ?? null, [f, m] = y(null), [g, C] = y(null), [w, T] = y("loading"), [E, D] = y([]), [O, k] = y(null), [A, j] = y("idle"), [M, N] = y(null), [P, F] = y(!1), [I, L] = y(() => [...pe]), [R, z] = y(100), [B, ee] = y(null), [V, H] = y("idle"), [U, G] = y(!1), [te, ne] = y(100), [K, q] = y(!1), [J, ae] = y(null), [oe, se] = y(null), [ce, le] = y(!1), fe = v(!0), ve = v(null), ye = v(null), be = v(!1), Se = v(!1), we = v(null), Te = v(0), Y = v(!1), De = v(null), ke = v(null), X = v(null), Fe = v(null), [Ie, Z] = y(u);
	Ie !== u && (Z(u), k(null), j("idle"), N(null), L([...pe]), z(100), ee(null), G(!1), ne(100), q(!1), H("idle"), C(null), T("loading"), ae(null), se(null), le(!1), ke.current = null, X.current = null, Y.current = !1, Te.current += 1), De.current = { schemaId: u };
	let Q = _(() => u ? Me({
		api: a,
		kind: "schema",
		schemaId: u,
		onEvent: (e) => {
			fe.current && (e.type === "run" ? k(e.run) : e.type === "run_error" && (k(null), ae(null)));
		}
	}) : null, [u]), Le = _(() => u ? Pe({
		api: a,
		schemaId: u
	}) : null, [u]);
	h(() => (fe.current = !0, () => {
		fe.current = !1;
	}), []), h(() => {
		O && (Ce(O.outcome) ? Y.current && (Y.current = !1, q(!0)) : Y.current = !0);
	}, [O]), h(() => {
		V === "loading" ? be.current = !0 : be.current && (be.current = !1, typeof document < "u" && document.activeElement === document.body && ye.current?.focus?.());
	}, [V]), h(() => {
		O && (X.current !== O.task_id && (X.current = O.task_id, se(null), ke.current = null), !Ce(O.outcome) && O.task_id !== null && O.task_id !== void 0 && (ke.current = O.task_id));
	}, [O]), h(() => {
		J !== null && O !== null && String(O.task_id) === String(J.taskId) && ae(null);
	}, [O, J]), h(() => {
		if (oe === null) return;
		let e = Fe.current;
		if (!e) return;
		let t = e.querySelector("[data-testid=\"plugin-ai-translation-schema-review-open\"]"), n = e.querySelector("[data-testid=\"plugin-ai-translation-schema-start\"]:not([disabled])");
		(t ?? n ?? e)?.focus?.();
	}, [oe]), h(() => {
		if (ce) {
			Se.current = !0;
			return;
		}
		if (!Se.current) return;
		Se.current = !1;
		let e = ve.current;
		e && e.isConnected ? e.focus() : (Fe.current?.querySelector("[data-testid=\"plugin-ai-translation-schema-start\"]:not([disabled])") ?? Fe.current)?.focus?.();
	}, [ce]), h(() => {
		let e = s(tt, "schema", et);
		return (!e?.ok || nt()) && F(!0), () => e?.release?.();
	}, []), h(() => {
		if (!u) return;
		let e = !1;
		return a.get(ue).then((t) => {
			e || m(t?.data?.available === !0);
		}).catch(() => {
			e || m(!1);
		}), a.get(`schemas/${u}/languages`).then((t) => {
			if (e) return;
			let n = Array.isArray(t?.data) ? t.data : [];
			D(n.filter((e) => e.code !== d));
		}).catch(() => {
			e || D([]);
		}), a.get(de, { params: { schema_id: u } }).then((t) => {
			e || (C(t?.data?.open_count ?? 0), T("ready"));
		}).catch(() => {
			e || (C(null), T("error"));
		}), () => {
			e = !0;
		};
	}, [u, d]), h(() => {
		if (u && Q) return Q.start(), () => Q.stop();
	}, [Q, u]), h(() => {
		if (u && Q) return Ne(Q, {
			doc: document,
			win: window
		});
	}, [Q, u]), h(() => {
		A === "error" && we.current?.focus();
	}, [A]);
	let Re = J ? {
		outcome: "running",
		task_id: J.taskId,
		started_at: new Date(J.atMs).toISOString(),
		attempted: 0,
		generated: 0,
		skipped: 0,
		failed: 0
	} : null, $ = J !== null && (O === null || String(O?.task_id) !== String(J.taskId)) ? Re : O, ze = $ ? Ee($) : null, Be = $ ? Oe(ze, {
		counterState: w,
		openCount: g,
		dismissedTaskId: oe,
		watched: ke.current === $.task_id
	}) : null, Ve = $ !== null && !Ce($.outcome), He = E.length === 0, Ue = A === "starting", We = V === "loading", Ge = M ? ie[M] : null, Ke = f === !0 && !Ve, Je = _(() => he(B, I, U), [
		B,
		I,
		U
	]), Ye = V === "ready" ? ge(Je) : null, Xe = V === "ready" && K, Ze = V === "ready", Qe = _e({
		selected: I,
		summary: Xe ? null : Je
	}), rt = () => {
		a.get(de, { params: { schema_id: u } }).then((e) => {
			fe.current && (C(e?.data?.open_count ?? 0), T("ready"));
		}).catch(() => {
			fe.current && (C(null), T("error"));
		});
	}, it = () => {
		rt(), q(!0);
	}, at = (e) => {
		L((t) => me(t.includes(e) ? t.filter((t) => t !== e) : [...t, e])), q(!0);
	}, ot = (e) => {
		let t = Number(e.target.value);
		W.includes(t) && (z(t), q(!0));
	}, st = async () => {
		if (We || Ue || !u || me(I).length === 0) return;
		let e = Te.current + 1;
		Te.current = e;
		let t = u, n = R;
		H("loading");
		let r = await xe({
			api: a,
			schemaId: t,
			limit: n,
			translationTypes: I
		});
		fe.current && e === Te.current && De.current?.schemaId === t && (r.ok ? (ee(r.items), G(r.truncated), ne(r.limit), q(!1), H("ready")) : (ee(null), G(!1), ne(n), q(!1), H("error")));
	}, ct = () => {
		$ && se($.task_id ?? null);
	}, lt = async () => {
		if (Ue) return;
		let e = Ae({
			surface: "schema",
			limit: R,
			t: l
		});
		if (!await o({
			title: e.title,
			message: e.message,
			confirmLabel: e.confirmLabel
		}) || !fe.current) return;
		j("starting"), N(null);
		let t = await Le?.start({
			translationTypes: I,
			maxItems: R
		}) ?? {
			ok: !1,
			reason: "ignored"
		};
		fe.current && (je(t.scope, De.current) || (t.ok ? (j("idle"), Y.current = !0, ae({
			taskId: t.task?.id ?? null,
			atMs: Date.now()
		}), Q?.stop(), Q?.start({
			awaitRun: !0,
			taskId: t.task?.id ?? null
		}), rt(), q(!0)) : t.reason === "pending" || t.reason === "ignored" || t.reason === "invalid" ? j("idle") : t.code === "already_running" ? (j("conflict"), Q?.stop(), Q?.start()) : (j("error"), N(t.code ?? "unexpected"))));
	};
	return P ? /* @__PURE__ */ x("div", {
		className: "aitr-schema",
		"data-testid": "plugin-ai-translation-schema",
		children: /* @__PURE__ */ x("div", {
			className: "aitr-styles-refused",
			role: "alert",
			"data-testid": "plugin-ai-translation-schema-styles-refused",
			children: l("styles.refused.section", "The AI translation section could not be styled, so it is not shown. Manual translation still works.")
		})
	}) : /* @__PURE__ */ S("div", {
		className: "aitr-schema",
		"data-testid": "plugin-ai-translation-schema",
		ref: Fe,
		tabIndex: -1,
		children: [
			/* @__PURE__ */ x("p", {
				className: "aitr-intro",
				children: l("schema.intro", "Suggests missing translations for the kinds you select below (ObjectTypes, attributes, select options, object values, statuses and reference types) in every enabled target language. You review every suggestion before it is saved; nothing is saved automatically.")
			}),
			f === !1 && /* @__PURE__ */ S("div", {
				className: "aitr-notice",
				role: "status",
				"data-testid": "plugin-ai-translation-schema-unavailable",
				children: [/* @__PURE__ */ x(n, {
					name: "info",
					"aria-hidden": "true"
				}), /* @__PURE__ */ x("span", { children: l("error.not_configured.body", "AI translation is not set up correctly. Ask an administrator to check the AI configuration. Manual translation still works.") })]
			}),
			w === "ready" && g !== null && g > 0 && /* @__PURE__ */ S("div", {
				className: "aitr-review-entry",
				children: [/* @__PURE__ */ x("p", {
					className: "aitr-open-count",
					"data-testid": "plugin-ai-translation-open-count",
					children: g === 1 ? l("schema.open_count.one", "{{count}} suggestion is waiting for review in this schema.", { count: g }) : l("schema.open_count.other", "{{count}} suggestions are waiting for review in this schema.", { count: g })
				}), /* @__PURE__ */ x(e, {
					ref: ve,
					type: "button",
					variant: "outline",
					size: "sm",
					leftIcon: "list-checks",
					"aria-haspopup": "dialog",
					"data-testid": "plugin-ai-translation-schema-review-open",
					onClick: () => le(!0),
					children: l("schema.review.open", "Review suggestions")
				})]
			}),
			$ && Be?.visible && /* @__PURE__ */ x(qe, {
				run: $,
				surface: "schema",
				openCount: g,
				startedAtMs: J?.atMs ?? null,
				pendingTaskId: J?.taskId ?? null,
				hasRunRow: $ === O && O !== null,
				onDismiss: Be.dismissible ? ct : null
			}),
			$ === null && f === !0 && /* @__PURE__ */ S("div", {
				className: "aitr-empty",
				"data-testid": "plugin-ai-translation-empty",
				children: [/* @__PURE__ */ x("p", {
					className: "aitr-empty-title",
					children: l("schema.empty.title", "No AI translation run yet")
				}), /* @__PURE__ */ x("p", {
					className: "aitr-empty-body",
					children: l("schema.empty.body", "Start a run to get suggestions for missing translations. You review and apply them before anything is saved.")
				})]
			}),
			/* @__PURE__ */ x($e, {
				open: ce,
				onClose: () => le(!1),
				schemaId: u,
				openCount: g,
				onChanged: it
			}),
			A === "conflict" && /* @__PURE__ */ S("div", {
				className: "aitr-notice",
				role: "status",
				"data-testid": "plugin-ai-translation-schema-conflict",
				children: [/* @__PURE__ */ x(n, {
					name: "clock",
					"aria-hidden": "true"
				}), /* @__PURE__ */ x("span", { children: l("schema.conflict.body", "An AI translation is already running for this schema. Wait for it to finish, then start again.") })]
			}),
			A === "error" && Ge && /* @__PURE__ */ S("div", {
				className: "aitr-error",
				role: "alert",
				"data-testid": "plugin-ai-translation-schema-error",
				children: [
					/* @__PURE__ */ S("p", {
						ref: we,
						tabIndex: -1,
						className: "aitr-error-title",
						"data-testid": "plugin-ai-translation-schema-error-title",
						children: [/* @__PURE__ */ x(n, {
							name: "circle-alert",
							"aria-hidden": "true"
						}), l(Ge.titleKey, Ge.title)]
					}),
					/* @__PURE__ */ x("p", {
						className: "aitr-error-body",
						children: l(Ge.bodyKey, Ge.body)
					}),
					re(M) && /* @__PURE__ */ x(e, {
						type: "button",
						variant: "outline",
						size: "sm",
						className: "h-auto min-h-8 whitespace-normal font-semibold",
						"data-testid": "plugin-ai-translation-schema-retry",
						onClick: lt,
						children: l("error.try_again", "Try again")
					})
				]
			}),
			Ke && /* @__PURE__ */ S("div", {
				className: "aitr-actions",
				children: [
					/* @__PURE__ */ S("fieldset", {
						className: "aitr-kinds",
						"data-testid": "plugin-ai-translation-schema-kinds",
						children: [/* @__PURE__ */ x("legend", {
							className: "aitr-kinds-legend",
							children: l("schema.kinds.legend", "Translate")
						}), /* @__PURE__ */ x("div", {
							className: "aitr-kinds-grid",
							children: pe.map((e) => /* @__PURE__ */ x(t, {
								id: `aitr-schema-kind-${e}`,
								"data-testid": `plugin-ai-translation-schema-kind-${e}`,
								label: l(`schema.kinds.${e}`, e),
								checked: I.includes(e),
								onChange: () => at(e),
								disabled: Ue || We
							}, e))
						})]
					}),
					!He && /* @__PURE__ */ S("div", {
						className: "aitr-limit-row",
						children: [
							/* @__PURE__ */ x("label", {
								htmlFor: "aitr-schema-limit",
								className: "aitr-limit-label",
								children: l("schema.limit.label", "At most")
							}),
							/* @__PURE__ */ x(r, {
								id: "aitr-schema-limit",
								"data-testid": "plugin-ai-translation-schema-limit",
								className: "h-8 w-auto py-0",
								value: String(R),
								options: W.map((e) => ({
									value: String(e),
									label: c(l("schema.limit.option", "{{count}} items"), { count: e })
								})),
								disabled: Ue || We,
								onChange: ot
							}),
							/* @__PURE__ */ x(e, {
								ref: ye,
								type: "button",
								variant: "outline",
								size: "sm",
								leftIcon: "search-check",
								className: "h-auto min-h-8 whitespace-normal font-semibold",
								"data-testid": "plugin-ai-translation-schema-check",
								loading: We,
								disabled: Ue || We || I.length === 0,
								onClick: st,
								children: Ze ? l("schema.check.again", "Check again") : l("schema.check.action", "Check")
							})
						]
					}),
					!He && /* @__PURE__ */ S("p", {
						className: `aitr-missing${Xe ? " aitr-missing-stale" : ""}`,
						role: "status",
						"aria-live": "polite",
						"data-testid": "plugin-ai-translation-schema-missing",
						children: [
							V === "idle" && l("schema.check.idle", "Check how many translations are missing in this selection."),
							V === "loading" && l("schema.missing.loading", "Counting missing translations…"),
							V === "error" && l("schema.check.failed", "The check did not finish. Check again, or start a run anyway."),
							V === "ready" && Ye && (Ye.key === "schema.missing.at_least" ? c(l("schema.missing.at_least", "At least {{count}} missing translations in this selection. The check stopped at {{limit}} items that need a translation."), {
								count: Ye.count,
								limit: te
							}) : Ye.key === "schema.missing.none" ? l("schema.missing.none", "No missing translations in this selection.") : /* @__PURE__ */ S(b, { children: [c(Ye.key === "schema.missing.one" ? l("schema.missing.one", "{{count}} missing translation in this selection.") : l("schema.missing.other", "{{count}} missing translations in this selection."), { count: Ye.count }), Je.requestable === 0 ? ` ${l("schema.missing.all_waiting", "Every missing translation in this selection already has a suggestion waiting for review.")}` : Je.waiting > 0 ? ` ${c(Je.waiting === 1 ? l("schema.missing.waiting.one", "{{count}} of them already has a suggestion waiting for review.") : l("schema.missing.waiting.other", "{{count}} of them already have a suggestion waiting for review."), { count: Je.waiting })}` : null] }))
						]
					}),
					!He && Xe && /* @__PURE__ */ x("p", {
						className: "aitr-helper",
						"data-testid": "plugin-ai-translation-schema-stale",
						children: l("schema.check.stale", "This result is out of date. Check again to see the current number.")
					}),
					Qe === "none_selected" && /* @__PURE__ */ x("p", {
						className: "aitr-helper",
						"data-testid": "plugin-ai-translation-schema-none-selected",
						children: l("schema.kinds.none_selected", "Select at least one kind to check or start a run.")
					}),
					/* @__PURE__ */ x(e, {
						type: "button",
						variant: "outline",
						size: "sm",
						leftIcon: "sparkles",
						className: "h-auto min-h-8 whitespace-normal font-semibold",
						"data-testid": "plugin-ai-translation-schema-start",
						disabled: Ue || We || He || Qe !== null,
						loading: Ue,
						onClick: lt,
						children: l("schema.start", "Translate schema with AI")
					}),
					!He && /* @__PURE__ */ x("p", {
						className: "aitr-helper",
						"data-testid": "plugin-ai-translation-schema-run-limit",
						children: c(l("schema.run_limit", "One run translates at most {{limit}} items."), { limit: R })
					}),
					He && /* @__PURE__ */ x("p", {
						className: "aitr-helper",
						"data-testid": "plugin-ai-translation-schema-prerequisite",
						children: l("schema.prerequisite", "Enable at least one target language for this schema to request translations.")
					})
				]
			})
		]
	});
}
// ../plugins/ai-translation/frontend/admin.css?inline
var it = ".aitr-admin{flex-direction:column;gap:8px;min-width:0;display:flex}.aitr-admin .aitr-admin-row{flex-wrap:wrap;align-items:center;gap:8px;display:flex}.aitr-admin .aitr-admin-limit-label{color:hsl(var(--foreground));font-size:14px;font-weight:500;line-height:20px}.aitr-admin .aitr-eligible,.aitr-admin .aitr-helper,.aitr-admin .aitr-review-note{max-width:65ch;color:hsl(var(--muted-foreground));overflow-wrap:anywhere;margin:0;font-size:12px;line-height:16px}.aitr-admin .aitr-review-notice{border:1px solid hsl(var(--border));background:hsl(var(--muted));color:hsl(var(--foreground));overflow-wrap:anywhere;border-radius:8px;margin:0;padding:16px;font-size:14px;line-height:20px}.aitr-admin .aitr-review-heading{color:hsl(var(--foreground));overflow-wrap:anywhere;outline:none;margin:0;font-size:14px;font-weight:600;line-height:20px}.aitr-admin .aitr-review-actions{flex-wrap:wrap;gap:8px;display:flex}.aitr-admin.aitr-admin-review{flex-direction:column;gap:8px;min-width:0;display:flex}.aitr-admin.aitr-admin-review .aitr-review-heading{font-size:14px;font-weight:600}.aitr-admin.aitr-admin-review .aitr-review-note,.aitr-admin.aitr-admin-review .aitr-review-notice{font-size:14px;line-height:20px}.aitr-admin.aitr-admin-review .aitr-review-actions{flex-wrap:wrap}.aitr-admin .aitr-notice{border:1px solid hsl(var(--border));background:hsl(var(--muted));color:hsl(var(--foreground));border-radius:8px;align-items:flex-start;gap:8px;padding:16px;font-size:14px;line-height:20px;display:flex}.aitr-admin .aitr-notice svg{flex:none;width:16px;height:16px}.aitr-admin .aitr-notice span{overflow-wrap:anywhere;min-width:0}.aitr-admin .aitr-error{border:1px solid hsl(var(--destructive) / .3);background:hsl(var(--destructive) / .1);border-radius:8px;flex-direction:column;gap:8px;padding:16px;display:flex}.aitr-admin .aitr-error-title{color:#b91c1c;outline:none;align-items:center;gap:8px;margin:0;font-size:14px;font-weight:600;line-height:20px;display:flex}.dark .aitr-admin .aitr-error-title{color:#f87171}.aitr-admin .aitr-error-title svg{flex:none;width:16px;height:16px}.aitr-admin .aitr-error-body{color:hsl(var(--foreground));overflow-wrap:anywhere;margin:0;font-size:14px;line-height:20px}.aitr-admin .aitr-result{border:1px solid hsl(var(--border));background:hsl(var(--card));border-radius:8px;outline:none;flex-direction:column;gap:8px;padding:16px;display:flex}.aitr-admin .aitr-result-title{color:hsl(var(--foreground));align-items:center;gap:8px;margin:0;font-size:14px;font-weight:600;line-height:20px;display:flex}.aitr-admin .aitr-result-title svg{flex:none;width:16px;height:16px}.aitr-admin .aitr-result-body{color:hsl(var(--foreground));overflow-wrap:anywhere;margin:0;font-size:14px;line-height:20px}.aitr-admin .aitr-skipped{flex-direction:column;gap:4px;display:flex}.aitr-admin .aitr-skipped-label{color:hsl(var(--muted-foreground));margin:0;font-size:12px;line-height:16px}.aitr-admin .aitr-skipped-list{flex-direction:column;gap:4px;margin:0;padding:0;list-style:none;display:flex}.aitr-admin .aitr-skipped-key{color:hsl(var(--foreground));overflow-wrap:anywhere;word-break:break-word;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12px;line-height:16px}.aitr-admin .aitr-styles-refused{border:1px solid hsl(var(--border));background:hsl(var(--muted));color:hsl(var(--foreground));border-radius:8px;padding:16px;font-size:14px;line-height:20px}.aitr-admin .aitr-run{border:1px solid hsl(var(--border));background:hsl(var(--card));border-radius:8px;flex-direction:column;gap:8px;padding:16px;display:flex}.aitr-admin .aitr-run-head{justify-content:space-between;align-items:flex-start;gap:8px;display:flex}.aitr-admin .aitr-run-head>button{flex:none}.aitr-admin .aitr-run-title{min-width:0;color:hsl(var(--foreground));overflow-wrap:anywhere;align-items:center;gap:8px;margin:0;font-size:14px;font-weight:600;line-height:20px;display:flex}.aitr-admin .aitr-run-title-error{color:#b91c1c}.dark .aitr-admin .aitr-run-title-error{color:#f87171}.aitr-admin .aitr-run-icon{flex:none;width:16px;height:16px}.aitr-admin .aitr-run-body{color:hsl(var(--foreground));overflow-wrap:anywhere;margin:0;font-size:14px;line-height:20px}.aitr-admin .aitr-run-bar{background:hsl(var(--muted));border-radius:9999px;width:180px;max-width:100%;height:6px;overflow:hidden}.aitr-admin .aitr-run-bar-fill{background:hsl(var(--primary));height:100%;display:block}.aitr-admin .aitr-run-bar-indeterminate{background:hsl(var(--primary));width:25%;height:100%;display:block}@media (prefers-reduced-motion:no-preference){.aitr-admin .aitr-run-bar-indeterminate{animation:1.5s ease-in-out infinite aitr-admin-indeterminate}}@media (prefers-reduced-motion:reduce){.aitr-admin .aitr-run-bar-indeterminate{background:hsl(var(--muted-foreground) / .3);width:100%}}@keyframes aitr-admin-indeterminate{0%{transform:translate(-100%)}to{transform:translate(400%)}}.aitr-admin .aitr-run-hint{border-top:1px solid hsl(var(--border));flex-direction:column;gap:4px;padding:8px 0 0;display:flex}.aitr-admin .aitr-run-hint-title{color:hsl(var(--foreground));align-items:center;gap:8px;margin:0;font-size:14px;font-weight:600;line-height:20px;display:flex}.aitr-admin .aitr-run-hint-title svg{flex:none;width:16px;height:16px}.aitr-admin .aitr-run-hint-body{color:hsl(var(--foreground));overflow-wrap:anywhere;margin:0;font-size:14px;font-weight:400;line-height:20px}.aitr-admin .aitr-run-started{color:hsl(var(--muted-foreground));margin:0;font-size:12px;line-height:16px}.aitr-admin .aitr-run-link{color:hsl(var(--primary));align-self:flex-start;font-size:14px;line-height:20px}.aitr-admin .aitr-run-link:focus-visible{outline:2px solid hsl(var(--ring));outline-offset:2px}@media (prefers-reduced-motion:no-preference){.aitr-admin .aitr-run-icon-spin{animation:1s linear infinite aitr-admin-spin}}@keyframes aitr-admin-spin{0%{transform:rotate(0)}to{transform:rotate(360deg)}}@media (width<=640px){.aitr-admin .aitr-admin-row,.aitr-admin .aitr-review-actions{flex-direction:column;align-items:stretch}}", at = "ai-translation";
function ot() {
	if (typeof document > "u") return !1;
	let e = document.querySelector("style[data-plugin-owner=\"ai-translation\"][data-plugin-style=\"admin\"]");
	return !!e && e.sheet === null;
}
function st({ filters: t, scopeRevision: i, canWrite: l, publishReview: u, leaveReview: d, refreshCatalog: f, reviewModal: g }) {
	let { t: _ } = p(at), C = t?.language ?? "en", w = typeof g?.open == "function" && typeof g?.getContainer == "function", [E, D] = y(null), [O, k] = y(0), [A, j] = y("loading"), [M, N] = y(null), [P, F] = y(null), [I, L] = y("idle"), [R, z] = y(null), [B, ee] = y(!1), [V, H] = y(null), [U, G] = y(!1), [te, ne] = y(!1), [K, q] = y(100), [J, ae] = y(!1), [oe, se] = y(null), [ce, le] = y(!1), ue = !!P && P.rows.length > 0, [de, fe] = y(null), [pe, me] = y(null), he = v(!0), ge = v(null), _e = v(null), ve = v(null), ye = v(null), be = v(null), xe = v(null), Se = v(null), we = v(C);
	be.current = { language: C };
	let Te = v(t), Y = v(i), De = v(K), ke = v(null), X = v(_), Me = v(null), Pe = v(g), Fe = v(w);
	Te.current = t, Y.current = i, De.current = K, ke.current = {
		publishReview: u,
		leaveReview: d,
		refreshCatalog: f
	}, X.current = _, Pe.current = g, Fe.current = w;
	let Ie = v(null);
	Ie.current === null && (Ie.current = Re({
		api: a,
		getFilters: () => Te.current,
		getScopeRevision: () => Y.current,
		getLimit: () => De.current,
		publishReview: (e) => ke.current.publishReview?.(e) ?? !1,
		leaveReview: () => ke.current.leaveReview?.(),
		refreshCatalog: () => ke.current.refreshCatalog?.(),
		canOpenReviewModal: () => Fe.current,
		invalidReasonText: () => X.current("admin.row_invalid", "This suggestion was not saved. Edit or discard it."),
		onEvent: (e) => Me.current?.(e)
	}));
	let Z = Ie.current;
	Me.current = (e) => {
		if (he.current) switch (e.type) {
			case "eligibility":
				D(e.eligibility), k(e.suggestionTotal), j(e.counterState ?? "loading");
				break;
			case "run":
				N(e.run);
				break;
			case "run_error":
				N(null), fe(null);
				break;
			case "started":
				L("idle");
				break;
			case "start_error":
				L(e.code === "already_running" ? "conflict" : "error"), z(e.code);
				break;
			case "review":
				F(Z.getReview()), H(null), e.focus && le(!0);
				break;
			case "review_empty":
				F(null), le(!1);
				break;
			case "review_closed":
				F(null), se(null), le(!1), U || H(null);
				break;
			case "applied":
				F(Z.getReview()), H({
					written: e.written,
					skipped: e.skipped,
					invalid: e.invalid,
					skippedKeys: e.skippedKeys ?? []
				}), _e.current?.focus();
				break;
			case "apply_rejected":
				H({ rejected: !0 }), _e.current?.focus();
				break;
			case "apply_unknown":
				G(!0), H({ unknown: !0 }), _e.current?.focus();
				break;
			case "apply_error":
				L("error"), z(e.code ?? "unexpected");
				break;
			case "discarded": F(Z.getReview());
		}
	}, h(() => (he.current = !0, () => {
		he.current = !1;
	}), []), h(() => {
		let e = s(at, "admin", it);
		return (!e?.ok || ot()) && ne(!0), () => e?.release?.();
	}, []), h(() => {
		Z.setLanguage(C);
		let e = we.current !== C;
		we.current = C, Z.clearReview(), F(null), se(null), H(null), G(!1), le(!1), j("loading"), me(null), fe(null), xe.current = null, e && (De.current = 100, q(100), N(null), L("idle"), z(null)), C !== "en" && (Z.load(), Z.loadRun(C));
	}, [
		Z,
		C,
		i
	]), h(() => () => Z.stop(), [Z]), h(() => Ne(Z, {
		doc: document,
		win: window
	}), [Z]), h(() => {
		M && (Se.current !== M.task_id && (Se.current = M.task_id, me(null), xe.current = null), !Ce(M.outcome) && M.task_id !== null && M.task_id !== void 0 && (xe.current = M.task_id));
	}, [M]), h(() => {
		de !== null && M !== null && String(M.task_id) === String(de.taskId) && fe(null);
	}, [M, de]), h(() => {
		if (pe === null) return;
		let e = ye.current;
		if (!e) return;
		let t = e.querySelector("[data-testid=\"plugin-ai-translation-admin-review\"]"), n = e.querySelector("[data-testid=\"plugin-ai-translation-admin-start\"]");
		(t ?? n ?? e)?.focus?.();
	}, [pe]), h(() => {
		I === "error" && ge.current?.focus();
	}, [I]), h(() => {
		ue && ce && (le(!1), ve.current?.focus());
	}, [ue, ce]);
	let Q = m(async () => {
		if (I === "starting") return;
		let e = Ae({
			surface: "admin",
			eligibleTotal: E?.state === "eligible" ? E.eligibleTotal : null,
			limit: K,
			t: _
		});
		if (!await o({
			title: e.title,
			message: e.message,
			confirmLabel: e.confirmLabel
		}) || !he.current) return;
		L("starting"), z(null);
		let t = await Z.start({ maxItems: K });
		he.current && (je(t.scope, be.current) || (t.ok ? (L("idle"), fe({
			taskId: t.task?.id ?? null,
			atMs: Date.now()
		}), Z.load()) : t.reason === "pending" || t.reason === "ignored" || t.reason === "superseded" ? L("idle") : (L(t.code === "already_running" ? "conflict" : "error"), z(t.code ?? "unexpected"))));
	}, [
		Z,
		I,
		E,
		K,
		_
	]), Le = m(async () => {
		if (J) return;
		ae(!0);
		let e = await Z.enterReview({ focus: !0 });
		he.current && (ae(!1), e.ok && e.count > 0 && (F(Z.getReview()), H(null), Fe.current && (Pe.current?.open?.(), se(Pe.current?.getContainer?.() ?? null))));
	}, [Z, J]), $ = m(async () => {
		ee(!0);
		let e = await Z.apply();
		he.current && (ee(!1), e.status === "confirmed" ? (F(Z.getReview()), H({
			written: e.written,
			skipped: e.skipped,
			invalid: e.invalid,
			skippedKeys: e.skippedKeys ?? []
		}), _e.current?.focus()) : e.status === "unknown" ? (G(!0), H({ unknown: !0 }), _e.current?.focus()) : e.status === "rejected" && (H({ rejected: !0 }), _e.current?.focus()));
	}, [Z]), ze = m(async () => {
		await Z.reconcile(), he.current && (G(!1), H(null), F(Z.getReview()));
	}, [Z]);
	if (C === "en") return null;
	if (te) return /* @__PURE__ */ x("div", {
		className: "aitr-admin",
		"data-testid": "plugin-ai-translation-admin",
		children: /* @__PURE__ */ x("div", {
			className: "aitr-styles-refused",
			role: "alert",
			"data-testid": "plugin-ai-translation-admin-styles-refused",
			children: _("styles.refused", "The AI translation action could not be styled, so it is not shown. Manual translation still works.")
		})
	});
	let Be = de ? {
		outcome: "running",
		task_id: de.taskId,
		started_at: new Date(de.atMs).toISOString(),
		attempted: 0,
		generated: 0,
		skipped: 0,
		failed: 0
	} : null, Ve = de !== null && (M === null || String(M?.task_id) !== String(de.taskId)) ? Be : M, He = Ve ? Ee(Ve) : null, Ue = Ve ? Oe(He, {
		counterState: A,
		openCount: O,
		dismissedTaskId: pe,
		watched: xe.current === Ve.task_id
	}) : null, We = Ve !== null && !Ce(Ve.outcome), Ge = I === "starting", Ke = R ? ie[R] : null, Je = (P?.rows ?? []).length, Ye = P?.total ?? Je, Xe = V?.skippedKeys ?? [], Ze = () => {
		Ve && me(Ve.task_id ?? null);
	}, Qe = /* @__PURE__ */ S(b, { children: [
		ue && /* @__PURE__ */ S(b, { children: [
			/* @__PURE__ */ x("p", {
				ref: ve,
				tabIndex: -1,
				className: "aitr-review-heading",
				"data-testid": "plugin-ai-translation-review-heading",
				children: c(Je === 1 ? _("admin.review.heading.one", "{{count}} suggestion to review for {{language}}") : _("admin.review.heading.other", "{{count}} suggestions to review for {{language}}"), {
					count: Je,
					language: C
				})
			}),
			Ye > Je && /* @__PURE__ */ x("p", {
				className: "aitr-review-note",
				"data-testid": "plugin-ai-translation-review-showing",
				children: c(_("admin.review.showing", "Showing {{shown}} of {{total}} suggestions. Apply or discard these to see the rest."), {
					shown: Je,
					total: Ye
				})
			}),
			!l && /* @__PURE__ */ x("p", {
				className: "aitr-review-notice",
				role: "note",
				"data-testid": "plugin-ai-translation-review-readonly",
				children: _("admin.review.readonly", "You can review these suggestions. Saving or discarding them requires permission to edit translations.")
			}),
			l && /* @__PURE__ */ x("p", {
				className: "aitr-review-note",
				children: _("admin.review.discard_help", "Discarded suggestions are not proposed again.")
			}),
			l && /* @__PURE__ */ S("div", {
				className: "aitr-review-actions",
				children: [/* @__PURE__ */ x(e, {
					type: "button",
					size: "sm",
					className: "h-auto min-h-8 whitespace-normal font-semibold",
					"data-testid": "plugin-ai-translation-review-apply",
					disabled: B || U || P.drafts.length === 0,
					loading: B,
					onClick: $,
					children: _("admin.apply", "Apply translations")
				}), !w && /* @__PURE__ */ x(e, {
					type: "button",
					variant: "ghost",
					size: "sm",
					className: "h-auto min-h-8 whitespace-normal font-semibold",
					"data-testid": "plugin-ai-translation-review-back",
					onClick: () => {
						d?.(), F(null);
					},
					children: _("admin.review.back", "Back to all texts")
				})]
			})
		] }),
		V?.rejected && /* @__PURE__ */ S("div", {
			className: "aitr-error",
			role: "alert",
			ref: _e,
			tabIndex: -1,
			"data-testid": "plugin-ai-translation-apply-rejected",
			children: [/* @__PURE__ */ S("p", {
				className: "aitr-error-title",
				children: [/* @__PURE__ */ x(n, {
					name: "circle-alert",
					"aria-hidden": "true"
				}), _("admin.apply_rejected.title", "Translations not saved")]
			}), /* @__PURE__ */ x("p", {
				className: "aitr-error-body",
				children: _("admin.apply_rejected.body", "The suggestions could not be saved. Nothing was changed. Try again.")
			})]
		}),
		V?.unknown && /* @__PURE__ */ S("div", {
			className: "aitr-error",
			role: "alert",
			ref: _e,
			tabIndex: -1,
			"data-testid": "plugin-ai-translation-apply-unknown",
			children: [
				/* @__PURE__ */ S("p", {
					className: "aitr-error-title",
					children: [/* @__PURE__ */ x(n, {
						name: "circle-alert",
						"aria-hidden": "true"
					}), _("admin.apply_unknown.title", "Result unknown")]
				}),
				/* @__PURE__ */ x("p", {
					className: "aitr-error-body",
					children: _("admin.apply_unknown.body", "The response was interrupted, so some translations may already be saved. Refetch the suggestions before applying again.")
				}),
				/* @__PURE__ */ x(e, {
					type: "button",
					variant: "outline",
					size: "sm",
					className: "h-auto min-h-8 whitespace-normal font-semibold",
					"data-testid": "plugin-ai-translation-apply-reconcile",
					onClick: ze,
					children: _("admin.apply_unknown.reconcile", "Refetch suggestions")
				})
			]
		}),
		V && !V.rejected && !V.unknown && /* @__PURE__ */ S("div", {
			className: "aitr-result",
			role: "status",
			ref: _e,
			tabIndex: -1,
			"data-testid": "plugin-ai-translation-apply-result",
			children: [
				/* @__PURE__ */ S("p", {
					className: "aitr-result-title",
					children: [/* @__PURE__ */ x(n, {
						name: "circle-check",
						"aria-hidden": "true"
					}), V.written === 1 ? c(_("admin.apply_result.one", "{{written}} translation saved."), { written: V.written }) : c(_("admin.apply_result.other", "{{written}} translations saved."), { written: V.written })]
				}),
				V.skipped > 0 && /* @__PURE__ */ x("p", {
					className: "aitr-result-body",
					children: c(_("admin.apply_skipped", "{{skipped}} skipped because the text was filled in the meantime."), { skipped: V.skipped })
				}),
				V.invalid > 0 && /* @__PURE__ */ x("p", {
					className: "aitr-result-body",
					children: c(_("admin.apply_invalid", "{{invalid}} not saved; see the marked rows."), { invalid: V.invalid })
				}),
				Xe.length > 0 && /* @__PURE__ */ S("div", {
					className: "aitr-skipped",
					children: [/* @__PURE__ */ x("p", {
						className: "aitr-skipped-label",
						children: _("admin.skipped_label", "Skipped keys")
					}), /* @__PURE__ */ x("ul", {
						className: "aitr-skipped-list",
						children: Xe.map((e) => /* @__PURE__ */ x("li", {
							className: "aitr-skipped-key",
							children: e
						}, e))
					})]
				})
			]
		})
	] });
	if (oe) return T(/* @__PURE__ */ x("div", {
		className: "aitr-admin aitr-admin-review",
		"data-testid": "plugin-ai-translation-admin-review-zone",
		children: Qe
	}), oe);
	if (ue) return /* @__PURE__ */ x("div", {
		className: "aitr-admin aitr-admin-review",
		"data-testid": "plugin-ai-translation-admin",
		children: Qe
	});
	let $e = E !== null && E.state === "eligible" && !We;
	return /* @__PURE__ */ S("div", {
		className: "aitr-admin",
		"data-testid": "plugin-ai-translation-admin",
		ref: ye,
		tabIndex: -1,
		children: [
			/* @__PURE__ */ S("div", {
				className: "aitr-admin-row",
				children: [$e && /* @__PURE__ */ S(b, { children: [
					/* @__PURE__ */ x("label", {
						htmlFor: "aitr-admin-limit",
						className: "aitr-admin-limit-label",
						children: _("admin.limit.label", "At most")
					}),
					/* @__PURE__ */ x(r, {
						id: "aitr-admin-limit",
						"data-testid": "plugin-ai-translation-admin-limit",
						className: "h-8 w-auto py-0",
						value: String(K),
						options: W.map((e) => ({
							value: String(e),
							label: c(_("admin.limit.option", "{{count}} texts"), { count: e })
						})),
						disabled: Ge,
						onChange: (e) => {
							let t = Number(e.target.value);
							W.includes(t) && q(t);
						}
					}),
					/* @__PURE__ */ x(e, {
						type: "button",
						variant: "outline",
						size: "sm",
						leftIcon: "sparkles",
						className: "h-auto min-h-8 whitespace-normal font-semibold",
						"data-testid": "plugin-ai-translation-admin-start",
						disabled: Ge,
						loading: Ge,
						onClick: Q,
						children: _("admin.action", "Translate with AI")
					})
				] }), O > 0 && /* @__PURE__ */ x(e, {
					type: "button",
					variant: "outline",
					size: "sm",
					className: "h-auto min-h-8 whitespace-normal font-semibold",
					"data-testid": "plugin-ai-translation-admin-review",
					"aria-haspopup": w ? "dialog" : void 0,
					disabled: J,
					loading: J,
					onClick: Le,
					children: c(O === 1 ? _("admin.review.one", "Review {{count}} suggestion") : _("admin.review.other", "Review {{count}} suggestions"), { count: O })
				})]
			}),
			E?.state === "eligible" && /* @__PURE__ */ x("p", {
				className: "aitr-eligible",
				"data-testid": "plugin-ai-translation-admin-eligible",
				children: E.eligibleTotal === 1 ? c(_("admin.eligible.one", "{{count}} missing text in this filter can be translated. One run covers up to {{limit}}."), {
					count: E.eligibleTotal,
					limit: K
				}) : c(_("admin.eligible.other", "{{count}} missing texts in this filter can be translated. One run covers up to {{limit}}."), {
					count: E.eligibleTotal,
					limit: K
				})
			}),
			E?.state === "none_missing" && /* @__PURE__ */ x("p", {
				className: "aitr-helper",
				"data-testid": "plugin-ai-translation-admin-none",
				children: _("admin.nothing_missing", "No missing translations in this filter.")
			}),
			E?.state === "missing_not_eligible" && /* @__PURE__ */ x("p", {
				className: "aitr-helper",
				"data-testid": "plugin-ai-translation-admin-ineligible",
				children: _("admin.missing_not_eligible", "The missing texts in this filter can't be translated with AI. They are technical strings, already have an open suggestion, or were discarded before. Translate them manually.")
			}),
			Ve && Ue?.visible && /* @__PURE__ */ x(qe, {
				run: Ve,
				surface: "admin",
				languageName: C,
				hasRunRow: Ve === M && M !== null,
				startedAtMs: de?.atMs ?? null,
				pendingTaskId: de?.taskId ?? null,
				onDismiss: Ue.dismissible ? Ze : null
			}),
			I === "conflict" && /* @__PURE__ */ S("div", {
				className: "aitr-notice",
				role: "status",
				"data-testid": "plugin-ai-translation-admin-conflict",
				children: [/* @__PURE__ */ x(n, {
					name: "clock",
					"aria-hidden": "true"
				}), /* @__PURE__ */ x("span", { children: c(_("admin.conflict.body", "An AI translation for {{language}} is already in progress. Wait for it to finish, then start the next block."), { language: C }) })]
			}),
			I === "error" && Ke && /* @__PURE__ */ S("div", {
				className: "aitr-error",
				role: "alert",
				"data-testid": "plugin-ai-translation-admin-error",
				children: [
					/* @__PURE__ */ S("p", {
						ref: ge,
						tabIndex: -1,
						className: "aitr-error-title",
						"data-testid": "plugin-ai-translation-admin-error-title",
						children: [/* @__PURE__ */ x(n, {
							name: "circle-alert",
							"aria-hidden": "true"
						}), _(Ke.titleKey, Ke.title)]
					}),
					/* @__PURE__ */ x("p", {
						className: "aitr-error-body",
						children: _(Ke.bodyKey, Ke.body)
					}),
					re(R) && /* @__PURE__ */ x(e, {
						type: "button",
						variant: "outline",
						size: "sm",
						className: "h-auto min-h-8 whitespace-normal font-semibold",
						"data-testid": "plugin-ai-translation-admin-retry",
						onClick: Q,
						children: _("error.try_again", "Try again")
					})
				]
			})
		]
	});
}
// ../plugins/ai-translation/frontend/index.jsx
var ct = "ai-translation:data";
function lt(e) {
	return ce({
		api: a,
		entityType: e?.entityType,
		entityId: e?.entityId
	});
}
function ut(e) {
	return Z({
		api: a,
		language: e?.language
	});
}
var dt = {
	translations: {
		en: E,
		de: D,
		es: O,
		fr: k,
		pt: A
	},
	translationPanelActions: [{
		id: "field-translation",
		label: "Translate with AI",
		labelKey: "panel.action",
		permission: ct,
		isPresent: lt,
		component: Ve
	}],
	schemaSettingsSections: [{
		id: "schema-translation",
		label: "AI-Translation",
		labelKey: "schema.tab",
		permission: ct,
		presentation: "tab",
		component: rt
	}],
	translationAdminActions: [{
		id: "ui-translation",
		label: "Translate with AI",
		labelKey: "admin.action",
		permission: "ai-translation:ui",
		isPresent: ut,
		component: st
	}]
};
export { dt as default };
