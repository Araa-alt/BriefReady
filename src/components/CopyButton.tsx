import { useState } from "react";
import { Check, Copy } from "lucide-react";

interface CopyButtonProps {
  getText: () => string;
  label: string;
  copiedLabel?: string;
  variant?: "primary" | "secondary";
}

function fallbackCopyText(text: string): boolean {
  try {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export function CopyButton({
  getText,
  label,
  copiedLabel = "Copied",
  variant = "secondary",
}: CopyButtonProps) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    const text = getText();
    let success = false;
    if (navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(text);
        success = true;
      } catch {
        success = fallbackCopyText(text);
      }
    } else {
      success = fallbackCopyText(text);
    }
    if (success) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    }
  }

  const baseClass =
    "inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600";

  const styleClass =
    variant === "primary"
      ? copied
        ? "bg-emerald-700 text-white"
        : "bg-slate-900 text-white hover:bg-slate-800"
      : copied
        ? "border border-emerald-300 bg-emerald-50 text-emerald-800"
        : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-900";

  return (
    <button type="button" onClick={handleCopy} className={`${baseClass} ${styleClass}`}>
      {copied ? (
        <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      ) : (
        <Copy className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      )}
      <span>{copied ? copiedLabel : label}</span>
    </button>
  );
}
