"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

interface EditableTextProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  singleLine?: boolean;
  ariaLabel?: string;
}

export function EditableText({
  value,
  onChange,
  placeholder = "Click to edit...",
  className,
  singleLine = false,
  ariaLabel,
}: EditableTextProps) {
  const ref = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "0px";
    el.style.height = `${el.scrollHeight}px`;
  }, [value]);

  useEffect(() => {
    function handleResize() {
      const el = ref.current;
      if (!el) return;
      el.style.height = "0px";
      el.style.height = `${el.scrollHeight}px`;
    }
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  return (
    <textarea
      ref={ref}
      rows={1}
      value={value}
      aria-label={ariaLabel}
      placeholder={placeholder}
      onChange={(e) => onChange(e.target.value)}
      onKeyDown={(e) => {
        if (singleLine && e.key === "Enter") {
          e.preventDefault();
          e.currentTarget.blur();
        }
      }}
      className={cn(
        "w-full bg-transparent border-0 resize-none overflow-hidden p-0 m-0 focus:outline-none focus:ring-1 focus:ring-indigo-400/50 rounded-xs hover:bg-indigo-50/40 transition-colors print:hover:bg-transparent print:focus:ring-0 placeholder:text-slate-400",
        className
      )}
    />
  );
}

