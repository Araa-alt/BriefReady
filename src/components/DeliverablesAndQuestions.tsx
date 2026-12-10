import { CheckSquare, ListChecks, MessageSquare } from "lucide-react";
import type { BriefReadyAnalysis } from "../engine/schema";
import {
  formatClientQuestionsText,
  formatDeliverablesText,
} from "../lib/formatters";
import { CopyButton } from "./CopyButton";

interface DeliverablesAndQuestionsProps {
  deliverables: BriefReadyAnalysis["deliverablesChecklist"];
  questions: BriefReadyAnalysis["clientQuestions"];
  checkedMap: Record<number, boolean>;
  onToggleDeliverable: (index: number) => void;
}

const PRIORITY_GROUPS: Array<{
  priority: "high" | "medium" | "low";
  title: string;
  subtitle: string;
  accentText: string;
}> = [
  {
    priority: "high",
    title: "High Priority",
    subtitle: "Blocks scope definition, resolves contradictions, or blocks project start",
    accentText: "text-rose-800",
  },
  {
    priority: "medium",
    title: "Medium Priority",
    subtitle: "Needed to finalize implementation details and tooling",
    accentText: "text-amber-800",
  },
  {
    priority: "low",
    title: "Low Priority",
    subtitle: "Useful refinements that can be decided later",
    accentText: "text-slate-700",
  },
];

export function DeliverablesAndQuestions({
  deliverables,
  questions,
  checkedMap,
  onToggleDeliverable,
}: DeliverablesAndQuestionsProps) {
  const completedCount = deliverables.filter((_, i) => Boolean(checkedMap[i])).length;

  return (
    <section
      id="checklist-questions"
      aria-label="Deliverables and client questions"
      className="grid grid-cols-1 gap-6 lg:grid-cols-12"
    >
      {/* Deliverables Checklist */}
      <article className="lg:col-span-5 rounded-xl border border-slate-200 bg-white overflow-hidden flex flex-col">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50/80 px-5 py-4">
          <div>
            <h2 className="inline-flex items-center gap-2 text-base font-semibold text-slate-900">
              <CheckSquare className="h-4 w-4 text-slate-700" aria-hidden="true" />
              Deliverables Checklist
            </h2>
            <p className="mt-0.5 text-xs text-slate-600 tabular-nums">
              Confirmed items only · {completedCount} of {deliverables.length} completed
            </p>
          </div>
          <CopyButton
            label="Copy Checklist"
            getText={() => formatDeliverablesText(deliverables, checkedMap)}
          />
        </header>

        {deliverables.length === 0 ? (
          <div className="px-5 py-8 text-sm text-slate-600">
            No confirmed deliverables were explicitly stated in the request. Clarify the deliverables list with the client before committing to scope.
          </div>
        ) : (
          <ul className="divide-y divide-slate-200">
            {deliverables.map((item, idx) => {
              const checked = Boolean(checkedMap[idx]);
              const checkboxId = `deliverable-check-${idx}`;
              return (
                <li key={idx} className="px-5 py-4 space-y-2">
                  <label
                    htmlFor={checkboxId}
                    className="flex items-start gap-3 cursor-pointer select-none"
                  >
                    <input
                      id={checkboxId}
                      type="checkbox"
                      checked={checked}
                      onChange={() => onToggleDeliverable(idx)}
                      className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-600 cursor-pointer shrink-0"
                    />
                    <span className="space-y-1 flex-1 min-w-0">
                      <span
                        className={`block text-sm font-semibold ${
                          checked
                            ? "line-through text-slate-400"
                            : "text-slate-900"
                        }`}
                      >
                        {item.deliverable}
                      </span>
                      <span className="block text-xs text-slate-600">
                        {item.granularity === "high_level"
                          ? "Confirmed high-level deliverable"
                          : "Confirmed detailed deliverable"}
                      </span>
                    </span>
                  </label>

                  <div className="pl-7 border-t border-slate-100 pt-2 space-y-1">
                    <span className="block text-[11px] font-semibold text-slate-500">
                      Supporting quotation
                    </span>
                    <p className="font-mono text-xs leading-relaxed text-slate-800">
                      “{item.exactSupportingPhrase}”
                    </p>
                  </div>

                  {item.unresolvedImplementationTasks.length > 0 && (
                    <div className="pl-7 pt-1 space-y-1">
                      <p className="text-xs font-semibold text-amber-800">
                        Unresolved implementation decisions (not yet agreed tasks):
                      </p>
                      <ul className="list-disc pl-4 space-y-0.5 text-xs text-slate-600">
                        {item.unresolvedImplementationTasks.map((task, tIdx) => (
                          <li key={tIdx}>{task}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </article>

      {/* Client Clarification Questions */}
      <article className="lg:col-span-7 rounded-xl border border-slate-200 bg-white overflow-hidden flex flex-col">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50/80 px-5 py-4">
          <div>
            <h2 className="inline-flex items-center gap-2 text-base font-semibold text-slate-900">
              <MessageSquare
                className="h-4 w-4 text-slate-700"
                aria-hidden="true"
              />
              Client Clarification Questions
            </h2>
            <p className="mt-0.5 text-xs text-slate-600 tabular-nums">
              Prioritised by scope and start risk · {questions.length} questions
            </p>
          </div>
          <CopyButton
            label="Copy Questions"
            getText={() => formatClientQuestionsText(questions)}
          />
        </header>

        {questions.length === 0 ? (
          <div className="px-5 py-8 text-sm text-slate-600">
            No follow-up clarification questions generated.
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {PRIORITY_GROUPS.map((group) => {
              const groupItems = questions.filter(
                (q) => q.priority === group.priority
              );
              if (groupItems.length === 0) return null;

              return (
                <div key={group.priority} className="px-5 py-4 space-y-3">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className={`text-xs font-semibold ${group.accentText}`}>
                      {group.title} ({groupItems.length})
                    </h3>
                    <span className="text-xs text-slate-500">{group.subtitle}</span>
                  </div>

                  <ol className="space-y-3">
                    {groupItems.map((q, idx) => (
                      <li
                        key={idx}
                        className="rounded-lg border border-slate-200 bg-slate-50/50 px-4 py-3 space-y-1"
                      >
                        <div className="flex items-start gap-2.5">
                          <span className="text-xs font-semibold text-slate-400 tabular-nums mt-0.5">
                            {idx + 1}.
                          </span>
                          <div className="space-y-1 flex-1">
                            <p className="text-sm font-medium text-slate-900">
                              {q.question}
                            </p>
                            <p className="text-xs text-slate-600">
                              {q.reason}{" "}
                              <span className="text-slate-400">
                                · {q.relatedCategory}
                              </span>
                            </p>
                          </div>
                        </div>
                      </li>
                    ))}
                  </ol>
                </div>
              );
            })}
          </div>
        )}

        <footer className="mt-auto border-t border-slate-200 bg-slate-50/50 px-5 py-3 text-xs text-slate-500 flex items-center gap-2">
          <ListChecks className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>
            Send high-priority questions first to unblock scope sign-off and accurate pricing.
          </span>
        </footer>
      </article>
    </section>
  );
}
