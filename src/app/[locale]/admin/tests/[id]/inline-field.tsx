"use client";

import * as React from "react";
import { Check, Eraser, Languages, Pencil, Underline, X } from "lucide-react";
import { RubyText } from "@/components/quiz/ruby-text";
import {
  findRubyTokenAtSelection,
  normalizeRubyToEditable,
  parseRubyTokens,
  removeRubyToken,
  RubyToken,
  upsertRubyToken,
} from "@/lib/ruby-markup";
import { sanitizeRubyHtml, stripHtmlTags } from "@/lib/strip-html";

function toEditableText(value: string, renderRuby: boolean): string {
  if (!value) return "";
  if (renderRuby) {
    return normalizeRubyToEditable(value);
  }
  return stripHtmlTags(value);
}

export interface InlineFieldProps {
  value: string;
  onSave: (nextValue: string) => void | Promise<void>;
  placeholder?: string;
  multiline?: boolean;
  renderRuby?: boolean;
  /** Enables the inline formatting toolbar (Underline, Romaji/Furigana, live preview). */
  richText?: boolean;
  /** Controls whether ruby/romaji readings are shown in display & preview modes. */
  showFurigana?: boolean;
  className?: string;
  inputClassName?: string;
  placeholderClassName?: string;
  emptyLabel?: string;
  autoEdit?: boolean;
  onAutoEditConsumed?: () => void;
  onBeforeEdit?: () => boolean;
  fieldId?: string;
  ariaLabel?: string;
}

function focusNextInlineField(currentEl: HTMLElement | null, reverse: boolean) {
  if (!currentEl) return;
  const root = currentEl.closest("[data-inline-editor-root]") || document;
  const all = Array.from(root.querySelectorAll<HTMLElement>('[data-inline-editable="true"]'));
  const idx = all.indexOf(currentEl);
  if (idx === -1) return;
  const next = all[reverse ? idx - 1 : idx + 1];
  if (next) {
    window.requestAnimationFrame(() => {
      next.dispatchEvent(new CustomEvent("inline-activate", { bubbles: false }));
    });
  }
}

export function InlineField({
  value,
  onSave,
  placeholder = "Click to edit…",
  multiline = false,
  renderRuby = false,
  richText = false,
  showFurigana = true,
  className = "",
  inputClassName = "",
  placeholderClassName = "text-slate-400 italic",
  emptyLabel,
  autoEdit = false,
  onAutoEditConsumed,
  onBeforeEdit,
  fieldId,
  ariaLabel,
}: InlineFieldProps) {
  const effectiveRenderRuby = renderRuby || richText;
  const editableInitial = React.useMemo(
    () => toEditableText(value, effectiveRenderRuby),
    [value, effectiveRenderRuby]
  );

  const [editing, setEditing] = React.useState(false);
  const [draft, setDraft] = React.useState(editableInitial);
  const [romajiPopoverOpen, setRomajiPopoverOpen] = React.useState(false);
  const [romajiSurface, setRomajiSurface] = React.useState("");
  const [romajiReading, setRomajiReading] = React.useState("");
  const [romajiEditingExisting, setRomajiEditingExisting] = React.useState(false);
  const selectionRangeRef = React.useRef<{ start: number; end: number }>({ start: 0, end: 0 });

  const containerRef = React.useRef<HTMLDivElement>(null);
  const inputRef = React.useRef<HTMLInputElement | HTMLTextAreaElement>(null);
  const romajiSurfaceRef = React.useRef<HTMLInputElement>(null);
  const romajiReadingRef = React.useRef<HTMLInputElement>(null);
  const cancelledRef = React.useRef(false);

  React.useEffect(() => {
    if (!editing) {
      setDraft(editableInitial);
    }
  }, [editableInitial, editing]);

  const startEditing = React.useCallback(() => {
    if (onBeforeEdit && !onBeforeEdit()) return;
    cancelledRef.current = false;
    setDraft(editableInitial);
    setRomajiPopoverOpen(false);
    setEditing(true);
  }, [editableInitial, onBeforeEdit]);

  React.useEffect(() => {
    if (autoEdit && !editing) {
      startEditing();
      onAutoEditConsumed?.();
    }
  }, [autoEdit, editing, onAutoEditConsumed, startEditing]);

  React.useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const handler = () => startEditing();
    el.addEventListener("inline-activate", handler);
    return () => el.removeEventListener("inline-activate", handler);
  }, [startEditing]);

  const autoResizeTextarea = React.useCallback((el: HTMLTextAreaElement | null) => {
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.max(el.scrollHeight, 44)}px`;
  }, []);

  React.useEffect(() => {
    if (!editing) return;
    const el = inputRef.current;
    if (!el) return;
    el.focus();
    if (!multiline) {
      el.select();
    } else if (el instanceof HTMLTextAreaElement) {
      el.setSelectionRange(el.value.length, el.value.length);
      autoResizeTextarea(el);
    }
  }, [editing, multiline, autoResizeTextarea]);

  const commit = React.useCallback(
    (moveDir?: "next" | "prev") => {
      if (cancelledRef.current) {
        cancelledRef.current = false;
        return;
      }
      let finalDraft = draft;
      if (
        romajiPopoverOpen &&
        romajiSurface.trim() &&
        (romajiReading.trim() || romajiEditingExisting)
      ) {
        finalDraft = upsertRubyToken(
          draft,
          selectionRangeRef.current,
          romajiSurface,
          romajiReading
        ).nextDraft;
        setDraft(finalDraft);
      }
      setRomajiPopoverOpen(false);
      setRomajiEditingExisting(false);
      setEditing(false);
      if (finalDraft !== editableInitial) {
        void onSave(finalDraft);
      }
      if (moveDir) {
        focusNextInlineField(containerRef.current, moveDir === "prev");
      }
    },
    [
      draft,
      editableInitial,
      onSave,
      romajiPopoverOpen,
      romajiSurface,
      romajiReading,
      romajiEditingExisting,
    ]
  );

  const cancel = React.useCallback(() => {
    cancelledRef.current = true;
    setRomajiPopoverOpen(false);
    setRomajiEditingExisting(false);
    setDraft(editableInitial);
    setEditing(false);
  }, [editableInitial]);

  // Outside click commits when richText toolbar is active (prevents toolbar clicks from closing)
  React.useEffect(() => {
    if (!editing || !richText) return;
    const handleMouseDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        commit();
      }
    };
    document.addEventListener("mousedown", handleMouseDown);
    return () => document.removeEventListener("mousedown", handleMouseDown);
  }, [editing, richText, commit]);

  const applyUnderline = React.useCallback(() => {
    const el = inputRef.current;
    if (!el) return;
    const start = el.selectionStart ?? draft.length;
    const end = el.selectionEnd ?? draft.length;
    const selected = draft.slice(start, end);

    let nextDraft: string;
    let nextStart: number;
    let nextEnd: number;

    if (selected.startsWith("<u>") && selected.endsWith("</u>") && selected.length >= 7) {
      const inner = selected.slice(3, -4);
      nextDraft = draft.slice(0, start) + inner + draft.slice(end);
      nextStart = start;
      nextEnd = start + inner.length;
    } else if (
      start >= 3 &&
      draft.slice(start - 3, start) === "<u>" &&
      draft.slice(end, end + 4) === "</u>"
    ) {
      nextDraft = draft.slice(0, start - 3) + selected + draft.slice(end + 4);
      nextStart = start - 3;
      nextEnd = nextStart + selected.length;
    } else {
      const inner = selected || "word";
      nextDraft = draft.slice(0, start) + `<u>${inner}</u>` + draft.slice(end);
      nextStart = start + 3;
      nextEnd = nextStart + inner.length;
    }

    setDraft(nextDraft);
    window.requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(nextStart, nextEnd);
      if (el instanceof HTMLTextAreaElement) autoResizeTextarea(el);
    });
  }, [draft, autoResizeTextarea]);

  const openRomajiForToken = React.useCallback((token: RubyToken) => {
    selectionRangeRef.current = { start: token.start, end: token.end };
    setRomajiSurface(token.surface);
    setRomajiReading(token.reading);
    setRomajiEditingExisting(true);
    setRomajiPopoverOpen(true);
    window.requestAnimationFrame(() => {
      const readingEl = romajiReadingRef.current;
      if (readingEl) {
        readingEl.focus();
        readingEl.select();
      }
    });
  }, []);

  const openRomajiPopover = React.useCallback(() => {
    const el = inputRef.current;
    if (!el) return;
    const start = el.selectionStart ?? draft.length;
    const end = el.selectionEnd ?? draft.length;

    const existing = findRubyTokenAtSelection(draft, start, end);
    if (existing) {
      openRomajiForToken(existing);
      return;
    }

    selectionRangeRef.current = { start, end };
    const selected = draft.slice(start, end);
    setRomajiSurface(selected);
    setRomajiReading("");
    setRomajiEditingExisting(false);
    setRomajiPopoverOpen(true);
    window.requestAnimationFrame(() => {
      if (selected.trim()) {
        romajiReadingRef.current?.focus();
      } else {
        romajiSurfaceRef.current?.focus();
      }
    });
  }, [draft, openRomajiForToken]);

  const applyRomaji = React.useCallback(() => {
    const surface = romajiSurface.trim();
    if (!surface) {
      romajiSurfaceRef.current?.focus();
      return;
    }
    const { nextDraft, cursor } = upsertRubyToken(
      draft,
      selectionRangeRef.current,
      surface,
      romajiReading
    );
    setDraft(nextDraft);
    setRomajiPopoverOpen(false);
    setRomajiEditingExisting(false);

    window.requestAnimationFrame(() => {
      const el = inputRef.current;
      if (!el) return;
      el.focus();
      el.setSelectionRange(cursor, cursor);
      if (el instanceof HTMLTextAreaElement) autoResizeTextarea(el);
    });
  }, [draft, romajiSurface, romajiReading, autoResizeTextarea]);

  const removeCurrentRomaji = React.useCallback(() => {
    const surface = romajiSurface.trim();
    if (!surface) {
      setRomajiPopoverOpen(false);
      setRomajiEditingExisting(false);
      return;
    }
    const { nextDraft, cursor } = upsertRubyToken(
      draft,
      selectionRangeRef.current,
      surface,
      ""
    );
    setDraft(nextDraft);
    setRomajiPopoverOpen(false);
    setRomajiEditingExisting(false);

    window.requestAnimationFrame(() => {
      const el = inputRef.current;
      if (!el) return;
      el.focus();
      el.setSelectionRange(cursor, cursor);
      if (el instanceof HTMLTextAreaElement) autoResizeTextarea(el);
    });
  }, [draft, romajiSurface, autoResizeTextarea]);

  const clearFormattingOnSelection = React.useCallback(() => {
    const el = inputRef.current;
    if (!el) return;
    const start = el.selectionStart ?? 0;
    const end = el.selectionEnd ?? draft.length;
    const hasSelection = end > start;
    const target = hasSelection ? draft.slice(start, end) : draft;
    const cleaned = target
      .replace(/<\/?u>/gi, "")
      .replace(/\{([^{}|]+)\|[^{}|]+\}/g, "$1")
      .replace(
        /([\u3041-\u30fa\u4e00-\u9fff\u3005\u3007]+)\[[ぁ-んァ-ヶーa-zA-Z0-9\s\-']+\]/g,
        "$1"
      );

    const nextDraft = hasSelection
      ? draft.slice(0, start) + cleaned + draft.slice(end)
      : cleaned;
    setDraft(nextDraft);
    window.requestAnimationFrame(() => {
      el.focus();
      if (el instanceof HTMLTextAreaElement) autoResizeTextarea(el);
    });
  }, [draft, autoResizeTextarea]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    if (e.key === "Escape") {
      e.preventDefault();
      cancel();
      return;
    }
    if (richText && (e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "u") {
      e.preventDefault();
      applyUnderline();
      return;
    }
    if (richText && (e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "r") {
      e.preventDefault();
      openRomajiPopover();
      return;
    }
    if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
      e.preventDefault();
      commit();
      return;
    }
    if (!multiline && e.key === "Tab") {
      e.preventDefault();
      commit(e.shiftKey ? "prev" : "next");
      return;
    }
    if (!multiline && e.key === "Enter") {
      e.preventDefault();
      commit();
    }
  };

  const rubyTokens = React.useMemo(
    () => (richText && editing ? parseRubyTokens(draft) : []),
    [richText, editing, draft]
  );
  const cleanDisplay = React.useMemo(
    () => (effectiveRenderRuby ? sanitizeRubyHtml(value) : stripHtmlTags(value)),
    [effectiveRenderRuby, value]
  );
  const displayEmpty = !cleanDisplay.trim();
  const hasRichMarkupInDraft =
    richText && (/<u>|\{[^{}|]+\|[^{}|]+\}|\[[ぁ-んァ-ヶーa-zA-Z0-9\s\-']+\]/.test(draft) || draft.includes("\n"));

  return (
    <div
      ref={containerRef}
      data-inline-editable="true"
      data-field-id={fieldId}
      className={`group/inline relative rounded-[2px] transition-colors ${
        editing
          ? ""
          : "cursor-text hover:outline-1 hover:outline-dashed hover:outline-[#6d912a]/70"
      } ${className}`}
      onClick={(e) => {
        if (!editing) {
          e.stopPropagation();
          startEditing();
        }
      }}
      title={editing ? undefined : "Click to edit"}
    >
      {editing ? (
        <div className="space-y-1.5" onClick={(e) => e.stopPropagation()}>
          {/* Rich Text Formatting Toolbar */}
          {richText && (
            <div className="flex flex-wrap items-center gap-1 rounded-[2px] border border-slate-300 bg-slate-100 px-1.5 py-1 text-[11px] text-slate-800 shadow-xs">
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={applyUnderline}
                title="Underline selected word (Ctrl/Cmd+U)"
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[2px] bg-white border border-slate-300 hover:bg-[#e8f4fc] hover:border-sky-400 font-bold"
              >
                <Underline className="w-3.5 h-3.5" />
                <span>Underline</span>
              </button>

              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={openRomajiPopover}
                title="Add Romaji / Furigana above selected word (Ctrl/Cmd+R)"
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[2px] bg-white border border-slate-300 hover:bg-[#e8f4fc] hover:border-sky-400 font-bold"
              >
                <Languages className="w-3.5 h-3.5 text-[#6d912a]" />
                <span>Romaji / Ruby</span>
              </button>

              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={clearFormattingOnSelection}
                title="Clear underline & romaji from selection (or whole field)"
                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-[2px] bg-white border border-slate-300 hover:bg-rose-50 hover:text-rose-700 font-semibold"
              >
                <Eraser className="w-3 h-3" />
                <span className="hidden sm:inline">Clear</span>
              </button>

              <span className="text-[10px] text-slate-500 hidden md:inline ml-1">
                Enter = new line · Ctrl+Enter = save
              </span>

              <div className="ml-auto flex items-center gap-1">
                <button
                  type="button"
                  onClick={cancel}
                  className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-[2px] border border-slate-300 bg-white hover:bg-slate-200 text-slate-600 font-semibold"
                >
                  <X className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={() => commit()}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[2px] bg-[#6d912a] hover:bg-[#7aa230] text-white font-bold"
                >
                  <Check className="w-3 h-3" />
                  <span>Done</span>
                </button>
              </div>
            </div>
          )}

          {/* 1-Click Existing Romaji / Furigana Chips */}
          {richText && rubyTokens.length > 0 && (
            <div className="flex flex-wrap items-center gap-1 rounded-[2px] border border-slate-200 bg-slate-50 px-1.5 py-1 text-[11px]">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mr-0.5">
                Romaji:
              </span>
              {rubyTokens.map((tok) => (
                <span
                  key={`${tok.start}-${tok.raw}`}
                  className="inline-flex items-center rounded-[2px] border border-[#b9ccaa] bg-white text-slate-800 overflow-hidden"
                >
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => openRomajiForToken(tok)}
                    title={`Click to edit romaji for "${tok.surface}"`}
                    className="inline-flex items-center gap-1 px-1.5 py-0.5 hover:bg-[#f4f8ee] transition-colors"
                  >
                    <span className="font-semibold">{tok.surface}</span>
                    <span className="text-slate-400">→</span>
                    <span className="text-[#4b6819] font-mono">{tok.reading}</span>
                  </button>
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => {
                      setDraft(removeRubyToken(draft, tok));
                      setRomajiPopoverOpen(false);
                      setRomajiEditingExisting(false);
                    }}
                    title={`Remove romaji from "${tok.surface}"`}
                    className="px-1 py-0.5 border-l border-slate-200 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                  >
                    <X className="w-2.5 h-2.5" />
                  </button>
                </span>
              ))}
            </div>
          )}

          {/* Compact Romaji / Furigana Input Bar */}
          {richText && romajiPopoverOpen && (
            <div className="flex flex-wrap items-center gap-1.5 rounded-[2px] border border-[#6d912a] bg-[#f4f8ee] px-2 py-1.5 text-xs text-slate-900">
              <input
                ref={romajiSurfaceRef}
                type="text"
                value={romajiSurface}
                onChange={(e) => setRomajiSurface(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    if (romajiSurface.trim() && !romajiReading.trim()) {
                      romajiReadingRef.current?.focus();
                    } else {
                      applyRomaji();
                    }
                  } else if (e.key === "Escape") {
                    e.preventDefault();
                    setRomajiPopoverOpen(false);
                    setRomajiEditingExisting(false);
                  }
                }}
                placeholder="Word (e.g. 食べる)"
                className="w-28 sm:w-36 h-7 px-2 rounded-[2px] border border-slate-300 bg-white text-xs"
              />
              <span className="text-slate-400 font-bold">→</span>
              <input
                ref={romajiReadingRef}
                type="text"
                value={romajiReading}
                onChange={(e) => setRomajiReading(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    applyRomaji();
                  } else if (e.key === "Escape") {
                    e.preventDefault();
                    setRomajiPopoverOpen(false);
                    setRomajiEditingExisting(false);
                  }
                }}
                placeholder="Romaji / Kana (e.g. taberu)"
                className="flex-1 min-w-[140px] h-7 px-2 rounded-[2px] border border-slate-300 bg-white text-xs"
              />
              <button
                type="button"
                onClick={applyRomaji}
                className="h-7 px-2.5 rounded-[2px] bg-[#6d912a] hover:bg-[#7ba232] text-white text-xs font-bold"
              >
                {romajiEditingExisting && !romajiReading.trim() ? "Remove" : "Apply"}
              </button>
              {romajiEditingExisting && (
                <button
                  type="button"
                  onClick={removeCurrentRomaji}
                  className="h-7 px-2 rounded-[2px] border border-rose-300 bg-white hover:bg-rose-50 text-rose-700 text-xs font-semibold"
                >
                  Remove
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setRomajiPopoverOpen(false);
                  setRomajiEditingExisting(false);
                }}
                className="h-7 px-2 rounded-[2px] border border-slate-300 bg-white text-slate-600 text-xs"
              >
                Cancel
              </button>
            </div>
          )}

          {multiline ? (
            <textarea
              ref={inputRef as React.RefObject<HTMLTextAreaElement>}
              aria-label={ariaLabel}
              rows={2}
              value={draft}
              placeholder={placeholder}
              onChange={(e) => {
                setDraft(e.target.value);
                autoResizeTextarea(e.target);
              }}
              onBlur={() => {
                if (!richText) commit();
              }}
              onKeyDown={handleKeyDown}
              className={`w-full resize-none rounded-[2px] border border-[#6d912a] bg-white text-slate-900 px-2.5 py-1.5 text-inherit font-inherit leading-relaxed outline-none ring-2 ring-[#6d912a]/20 ${inputClassName}`}
            />
          ) : (
            <input
              ref={inputRef as React.RefObject<HTMLInputElement>}
              type="text"
              aria-label={ariaLabel}
              value={draft}
              placeholder={placeholder}
              onChange={(e) => setDraft(e.target.value)}
              onBlur={() => {
                if (!richText) commit();
              }}
              onKeyDown={handleKeyDown}
              className={`w-full rounded-[2px] border border-[#6d912a] bg-white text-slate-900 px-2 py-0.5 text-inherit font-inherit leading-inherit outline-none ring-2 ring-[#6d912a]/20 ${inputClassName}`}
            />
          )}

          {/* Live Rich Preview (always shows readings while editing) */}
          {hasRichMarkupInDraft && (
            <div className="rounded-[2px] border border-dashed border-slate-300 bg-slate-50/90 px-3 py-2 text-slate-900">
              <div className="flex items-center justify-between gap-2 text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-0.5">
                <span>Live Preview</span>
                {!showFurigana && (
                  <span className="text-amber-600 normal-case font-semibold">
                    (Top-bar Romaji toggle is OFF)
                  </span>
                )}
              </div>
              <RubyText html={draft} showFurigana={true} />
            </div>
          )}
        </div>
      ) : (
        <div className="flex items-start gap-1.5 min-h-[1.4em] px-1 py-0.5">
          <div className="flex-1 min-w-0 break-words">
            {displayEmpty ? (
              <span className={placeholderClassName}>{emptyLabel ?? placeholder}</span>
            ) : effectiveRenderRuby ? (
              <RubyText html={cleanDisplay} showFurigana={showFurigana} />
            ) : (
              <span className="whitespace-pre-line">{cleanDisplay}</span>
            )}
          </div>
          <span
            aria-hidden="true"
            className="mt-0.5 shrink-0 rounded p-0.5 opacity-0 transition-opacity group-hover/inline:opacity-80"
          >
            <Pencil className="w-3 h-3" />
          </span>
        </div>
      )}
    </div>
  );
}
