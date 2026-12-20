"use client";

import * as React from "react";
import { Pencil } from "lucide-react";
import { RubyText } from "@/components/quiz/ruby-text";
import { sanitizeRubyHtml, stripHtmlTags } from "@/lib/strip-html";

function toEditableText(value: string, renderRuby: boolean): string {
  if (!value) return "";
  if (renderRuby) {
    const cleaned = sanitizeRubyHtml(value);
    return cleaned
      .replace(/<rp\b[^>]*>[\s\S]*?<\/rp>/gi, "")
      .replace(/<ruby\b[^>]*>([\s\S]*?)<rt\b[^>]*>([\s\S]*?)<\/rt>[\s\S]*?<\/ruby>/gi, "$1[$2]")
      .replace(/<\/?[a-zA-Z][^>]*>/g, "");
  }
  return stripHtmlTags(value);
}

export interface InlineFieldProps {
  value: string;
  onSave: (nextValue: string) => void | Promise<void>;
  placeholder?: string;
  multiline?: boolean;
  renderRuby?: boolean;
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
  className = "",
  inputClassName = "",
  placeholderClassName = "text-[var(--muted-foreground)]/70 italic",
  emptyLabel,
  autoEdit = false,
  onAutoEditConsumed,
  onBeforeEdit,
  fieldId,
  ariaLabel,
}: InlineFieldProps) {
  const editableInitial = React.useMemo(() => toEditableText(value, renderRuby), [value, renderRuby]);
  const [editing, setEditing] = React.useState(false);
  const [draft, setDraft] = React.useState(editableInitial);
  const containerRef = React.useRef<HTMLDivElement>(null);
  const inputRef = React.useRef<HTMLInputElement | HTMLTextAreaElement>(null);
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

  React.useEffect(() => {
    if (!editing) return;
    const el = inputRef.current;
    if (!el) return;
    el.focus();
    el.select();
    if (multiline && el instanceof HTMLTextAreaElement) {
      el.style.height = "auto";
      el.style.height = `${Math.max(el.scrollHeight, 36)}px`;
    }
  }, [editing, multiline]);

  const commit = React.useCallback(
    (moveDir?: "next" | "prev") => {
      if (cancelledRef.current) {
        cancelledRef.current = false;
        return;
      }
      setEditing(false);
      if (draft !== editableInitial) {
        void onSave(draft);
      }
      if (moveDir) {
        focusNextInlineField(containerRef.current, moveDir === "prev");
      }
    },
    [draft, editableInitial, onSave]
  );

  const cancel = React.useCallback(() => {
    cancelledRef.current = true;
    setDraft(editableInitial);
    setEditing(false);
  }, [editableInitial]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    if (e.key === "Escape") {
      e.preventDefault();
      cancel();
      return;
    }
    if (e.key === "Tab") {
      e.preventDefault();
      commit(e.shiftKey ? "prev" : "next");
      return;
    }
    if (e.key === "Enter" && (!multiline || !e.shiftKey)) {
      e.preventDefault();
      commit();
    }
  };

  const cleanDisplay = React.useMemo(
    () => (renderRuby ? sanitizeRubyHtml(value) : stripHtmlTags(value)),
    [renderRuby, value]
  );
  const displayEmpty = !cleanDisplay.trim();

  return (
    <div
      ref={containerRef}
      data-inline-editable="true"
      data-field-id={fieldId}
      className={`group/inline relative rounded-md transition-colors ${
        editing ? "" : "cursor-text hover:bg-[var(--surface-muted)]/60"
      } ${className}`}
      onDoubleClick={(e) => {
        e.stopPropagation();
        if (!editing) startEditing();
      }}
      title={editing ? undefined : "Double-click to edit"}
    >
      {editing ? (
        multiline ? (
          <textarea
            ref={inputRef as React.RefObject<HTMLTextAreaElement>}
            aria-label={ariaLabel}
            rows={1}
            value={draft}
            placeholder={placeholder}
            onChange={(e) => {
              setDraft(e.target.value);
              e.target.style.height = "auto";
              e.target.style.height = `${Math.max(e.target.scrollHeight, 36)}px`;
            }}
            onBlur={() => commit()}
            onKeyDown={handleKeyDown}
            className={`w-full resize-none rounded-md border border-[var(--primary)] bg-[var(--surface)] px-2 py-1 text-inherit font-inherit leading-inherit outline-none ring-2 ring-[var(--primary)]/15 ${inputClassName}`}
          />
        ) : (
          <input
            ref={inputRef as React.RefObject<HTMLInputElement>}
            type="text"
            aria-label={ariaLabel}
            value={draft}
            placeholder={placeholder}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={() => commit()}
            onKeyDown={handleKeyDown}
            className={`w-full rounded-md border border-[var(--primary)] bg-[var(--surface)] px-2 py-0.5 text-inherit font-inherit leading-inherit outline-none ring-2 ring-[var(--primary)]/15 ${inputClassName}`}
          />
        )
      ) : (
        <div className="flex items-start gap-1.5 min-h-[1.4em] px-1 py-0.5">
          <div className="flex-1 min-w-0 break-words">
            {displayEmpty ? (
              <span className={placeholderClassName}>{emptyLabel ?? placeholder}</span>
            ) : renderRuby ? (
              <RubyText html={cleanDisplay} />
            ) : (
              <span className="whitespace-pre-wrap">{cleanDisplay}</span>
            )}
          </div>
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.stopPropagation();
              startEditing();
            }}
            aria-label={ariaLabel ? `Edit ${ariaLabel}` : "Edit"}
            className="mt-0.5 shrink-0 rounded p-0.5 text-[var(--muted-foreground)] opacity-0 transition-opacity hover:bg-[var(--surface-muted)] hover:text-[var(--foreground)] group-hover/inline:opacity-100 focus:opacity-100"
          >
            <Pencil className="w-3 h-3" />
          </button>
        </div>
      )}
    </div>
  );
}
