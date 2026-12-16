"use client";

import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { sanitizeResumeText } from "@/lib/utils";

export type InlineFormatType = "bold" | "italic" | "underline";

const FORMAT_MARKERS: Record<InlineFormatType, string> = {
  bold: "**",
  italic: "*",
  underline: "__",
};

interface EditableTextProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  style?: React.CSSProperties;
  singleLine?: boolean;
  onEnter?: () => void;
  onBackspaceEmpty?: () => void;
  onMultiLinePaste?: (lines: string[]) => void;
  autoFocus?: boolean;
  ariaLabel?: string;
  inline?: boolean;
}

function renderFormattedText(rawText: string): React.ReactNode {
  const text = sanitizeResumeText(rawText);
  if (!text.includes("**") && !text.includes("__") && !text.includes("*")) {
    return text;
  }

  const tokens = text.split(/(\*\*[^*]+\*\*|__[^_]+__|\*[^*]+\*)/g);
  return tokens.map((token, idx) => {
    if (token.startsWith("**") && token.endsWith("**") && token.length > 4) {
      return (
        <strong key={idx} className="font-bold">
          {token.slice(2, -2)}
        </strong>
      );
    }
    if (token.startsWith("__") && token.endsWith("__") && token.length > 4) {
      return (
        <span key={idx} className="underline">
          {token.slice(2, -2)}
        </span>
      );
    }
    if (token.startsWith("*") && token.endsWith("*") && token.length > 2) {
      return (
        <em key={idx} className="italic">
          {token.slice(1, -1)}
        </em>
      );
    }
    return token;
  });
}

export function EditableText({
  value,
  onChange,
  placeholder = "Click to edit...",
  className = "",
  style,
  singleLine = false,
  onEnter,
  onBackspaceEmpty,
  onMultiLinePaste,
  autoFocus = false,
  ariaLabel,
  inline = false,
}: EditableTextProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const pendingSelectionRef = useRef<{ start: number; end: number } | null>(
    null
  );
  const [isFocused, setIsFocused] = useState(autoFocus);
  const [localValue, setLocalValue] = useState(value);

  // While focused, keep the textarea driven by raw local input so parent
  // normalization (e.g. Skills comma trimming) never resets the caret to the end.
  const activeValue = isFocused ? localValue : value;

  const hasFormatting =
  activeValue.includes("**") ||
    activeValue.includes("__") ||
    activeValue.includes("*");
  const showFormattedPreview =
  !isFocused && hasFormatting && activeValue.trim() !== "";

  const resizeTextarea = useCallback(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, []);

  useEffect(() => {
    resizeTextarea();
}, [activeValue, resizeTextarea, style, isFocused]);

useLayoutEffect(() => {
  const pending = pendingSelectionRef.current;
  const el = textareaRef.current;
  if (pending && el && document.activeElement === el) {
    el.setSelectionRange(pending.start, pending.end);
  }
  pendingSelectionRef.current = null;
}, [activeValue]);

useEffect(() => {
  const el = textareaRef.current;
  if (!el) return;
  const observer = new ResizeObserver(() => {
    resizeTextarea();
  });
  observer.observe(el);
  return () => observer.disconnect();
}, [resizeTextarea]);

const prevAutoFocusRef = useRef(false);
useEffect(() => {
    const becameAutoFocus = autoFocus && !prevAutoFocusRef.current;
    prevAutoFocusRef.current = autoFocus;
    if (becameAutoFocus && textareaRef.current) {
      const el = textareaRef.current;
      if (document.activeElement !== el) {
        el.focus();
        const len = el.value.length;
        el.setSelectionRange(len, len);
      }
    }
  }, [autoFocus]);

const applyFormat = useCallback(
  (format: InlineFormatType) => {
    const el = textareaRef.current;
    if (!el) return;

    const base = isFocused ? localValue : value;
    const marker = FORMAT_MARKERS[format];
    const start = el.selectionStart ?? 0;
    const end = el.selectionEnd ?? 0;
    const selected = base.slice(start, end);
    const mLen = marker.length;

    let nextValue: string;
    let nextStart: number;
    let nextEnd: number;

    if (
      selected.startsWith(marker) &&
      selected.endsWith(marker) &&
      selected.length >= mLen * 2
    ) {
      const unwrapped = selected.slice(mLen, -mLen);
      nextValue = base.slice(0, start) + unwrapped + base.slice(end);
      nextStart = start;
      nextEnd = start + unwrapped.length;
    } else if (
      start >= mLen &&
          base.slice(start - mLen, start) === marker &&
        base.slice(end, end + mLen) === marker
        ) {
    nextValue =
base.slice(0, start - mLen) + selected + base.slice(end + mLen);
nextStart = start - mLen;
nextEnd = end - mLen;
        } else {
  nextValue =
  base.slice(0, start) + marker + selected + marker + base.slice(end);
  nextStart = start + mLen;
  nextEnd = end + mLen;
}

setLocalValue(nextValue);
onChange(nextValue);
requestAnimationFrame(() => {
  if (textareaRef.current) {
    textareaRef.current.focus();
    textareaRef.current.setSelectionRange(nextStart, nextEnd);
  }
});
      },
[isFocused, localValue, value, onChange]
    );

useEffect(() => {
  const el = textareaRef.current;
  if (!el) return;
  const handler = (e: Event) => {
    const custom = e as CustomEvent<InlineFormatType>;
    if (custom.detail) {
      applyFormat(custom.detail);
    }
  };
  el.addEventListener("resume-format-selection", handler);
  return () => el.removeEventListener("resume-format-selection", handler);
}, [applyFormat]);

const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
  if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey) {
    const key = e.key.toLowerCase();
    if (key === "b") {
      e.preventDefault();
      applyFormat("bold");
      return;
    }
    if (key === "i") {
      e.preventDefault();
      applyFormat("italic");
      return;
    }
    if (key === "u") {
      e.preventDefault();
      applyFormat("underline");
      return;
    }
  }

  if (e.key === "Enter" && !e.shiftKey) {
    if (onEnter) {
      e.preventDefault();
      onEnter();
      return;
    }
    if (singleLine) {
      e.preventDefault();
      e.currentTarget.blur();
    }
  } else if (e.key === "Backspace" && activeValue === "" && onBackspaceEmpty) {
    e.preventDefault();
    onBackspaceEmpty();
  }
};

const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
  const raw = e.target.value;
  const next = singleLine ? raw.replace(/\r?\n/g, " ") : raw;
  if (next !== raw) {
    pendingSelectionRef.current = {
      start: e.target.selectionStart ?? next.length,
      end: e.target.selectionEnd ?? next.length,
    };
  }
  setLocalValue(next);
  onChange(next);
};

const handleFocus = () => {
  setLocalValue(value);
  setIsFocused(true);
};

const handleBlur = () => {
  setIsFocused(false);
};

const handlePaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
  if (!onMultiLinePaste) return;
  const text = e.clipboardData.getData("text");
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length > 1) {
    e.preventDefault();
    onMultiLinePaste(lines);
  }
};

if (inline) {
  return (
    <span className="inline-grid align-baseline items-baseline print:contents">
      <span
        aria-hidden="true"
        style={style}
        className={`col-start-1 row-start-1 invisible whitespace-pre print:hidden ${className}`}
      >
        {activeValue || placeholder}
      </span>
      <textarea
        ref={textareaRef}
        data-editable-text="true"
        rows={1}
        value={activeValue}
        onChange={handleChange}
        onKeyDown={handleKeyDown}
        onPaste={handlePaste}
        onFocus={handleFocus}
        onBlur={handleBlur}
        placeholder={placeholder}
        aria-label={ariaLabel ?? placeholder}
        style={style}
        className={`col-start-1 row-start-1 w-full min-w-[2ch] resize-none overflow-hidden bg-transparent p-0 m-0 border-0 outline-none rounded-[2px] transition-colors duration-100 hover:bg-zinc-900/[0.03] hover:ring-1 hover:ring-dashed hover:ring-zinc-300 focus:bg-blue-50/30 focus:ring-1 focus:ring-dashed focus:ring-blue-400 placeholder:text-zinc-300 print:hidden ${className}`}
      />
      <span
        style={style}
        className={`hidden print:inline whitespace-pre-wrap break-words ${className}`}
      >
        {renderFormattedText(activeValue)}
      </span>
    </span>
  );
}

return (
  <>
    {showFormattedPreview && (
      <span
        role="textbox"
        tabIndex={0}
        style={style}
        onClick={() => {
          setLocalValue(value);
          setIsFocused(true);
          requestAnimationFrame(() => textareaRef.current?.focus());
        }}
        onFocus={() => {
          setLocalValue(value);
          setIsFocused(true);
          requestAnimationFrame(() => textareaRef.current?.focus());
        }}
        className={`${inline ? "inline" : "block w-full"
          } cursor-text whitespace-pre-wrap break-words rounded-[2px] hover:bg-zinc-900/[0.03] hover:ring-1 hover:ring-dashed hover:ring-zinc-300 print:hidden ${className}`}
      >
        {renderFormattedText(activeValue)}
      </span>
    )}

      <textarea
              ref={textareaRef}
      data-editable-text="true"
      rows={1}
      value={activeValue}
      onChange={handleChange}
      onKeyDown={handleKeyDown}
      onPaste={handlePaste}
      onFocus={handleFocus}
      onBlur={handleBlur}
      placeholder={placeholder}
      aria-label={ariaLabel ?? placeholder}
      style={style}
      className={`${showFormattedPreview ? "hidden" : "block"
        } w-full min-w-0 whitespace-pre-wrap break-words resize-none overflow-hidden bg-transparent p-0 m-0 border-0 outline-none rounded-[2px] transition-colors duration-100 hover:bg-zinc-900/[0.03] hover:ring-1 hover:ring-dashed hover:ring-zinc-300 focus:bg-blue-50/30 focus:ring-1 focus:ring-dashed focus:ring-blue-400 placeholder:text-zinc-300 print:hidden ${className}`}
    />

      <span
              style={style}
      className={`${inline ? "hidden print:inline" : "hidden print:block"
        } whitespace-pre-wrap break-words ${className}`}
    >
    {renderFormattedText(activeValue)}
  </span>
          </>
          );
}
