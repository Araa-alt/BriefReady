import { AlertCircle, RotateCcw } from "lucide-react";
import { formatProjectBriefText, type EditableProjectBrief } from "../lib/formatters";
import { CopyButton } from "./CopyButton";

interface ProjectBriefEditorProps {
  brief: EditableProjectBrief;
  onChange: (updated: EditableProjectBrief) => void;
  onReset: () => void;
  isEdited: boolean;
}

function isUnconfirmed(value: string): boolean {
  return value.toLowerCase().includes("to be confirmed");
}

function linesToArray(text: string): string[] {
  return text
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
}

export function ProjectBriefEditor({
  brief,
  onChange,
  onReset,
  isEdited,
}: ProjectBriefEditorProps) {
  function updateField<K extends keyof EditableProjectBrief>(
    key: K,
    value: EditableProjectBrief[K]
  ) {
    onChange({ ...brief, [key]: value });
  }

  return (
    <section
      id="project-brief"
      aria-labelledby="brief-heading"
      className="rounded-xl border border-slate-200 bg-white overflow-hidden"
    >
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 bg-slate-50/80 px-6 py-4">
        <div>
          <h2 id="brief-heading" className="text-lg font-semibold text-slate-900">
            Draft Project Brief
          </h2>
          <p className="mt-0.5 text-xs text-slate-600">
            Built strictly from confirmed information. Edit any field directly before sharing with your client.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {isEdited && (
            <button
              type="button"
              onClick={onReset}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset edits</span>
            </button>
          )}
          <CopyButton
            label="Copy Project Brief"
            getText={() => formatProjectBriefText(brief)}
          />
        </div>
      </header>

      <div className="grid grid-cols-1 gap-5 p-6 md:grid-cols-2">
        {/* Project Title */}
        <div className="md:col-span-2 space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="brief-title"
              className="text-xs font-semibold text-slate-700"
            >
              Project Title
            </label>
            {isUnconfirmed(brief.projectTitle) && (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-800">
                <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                Needs confirmation
              </span>
            )}
          </div>
          <input
            id="brief-title"
            type="text"
            value={brief.projectTitle}
            onChange={(e) => updateField("projectTitle", e.target.value)}
            className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-900 focus:border-blue-600 focus:outline-none"
          />
        </div>

        {/* Project Overview */}
        <div className="md:col-span-2 space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="brief-summary"
              className="text-xs font-semibold text-slate-700"
            >
              Project Overview
            </label>
            {isUnconfirmed(brief.projectSummary) && (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-800">
                <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                Contains unconfirmed scope
              </span>
            )}
          </div>
          <textarea
            id="brief-summary"
            rows={3}
            value={brief.projectSummary}
            onChange={(e) => updateField("projectSummary", e.target.value)}
            className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm leading-relaxed text-slate-800 focus:border-blue-600 focus:outline-none"
          />
        </div>

        {/* Business Goals */}
        <div className="space-y-1.5">
          <label
            htmlFor="brief-goals"
            className="block text-xs font-semibold text-slate-700"
          >
            Business Goals (one per line)
          </label>
          <textarea
            id="brief-goals"
            rows={3}
            placeholder="To be confirmed"
            value={brief.businessGoals.join("\n")}
            onChange={(e) => updateField("businessGoals", linesToArray(e.target.value))}
            className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm leading-relaxed text-slate-800 focus:border-blue-600 focus:outline-none"
          />
        </div>

        {/* Confirmed Deliverables */}
        <div className="space-y-1.5">
          <label
            htmlFor="brief-deliverables"
            className="block text-xs font-semibold text-slate-700"
          >
            Confirmed Deliverables (one per line)
          </label>
          <textarea
            id="brief-deliverables"
            rows={3}
            placeholder="To be confirmed"
            value={brief.highLevelDeliverables.join("\n")}
            onChange={(e) =>
              updateField("highLevelDeliverables", linesToArray(e.target.value))
            }
            className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm leading-relaxed text-slate-800 focus:border-blue-600 focus:outline-none"
          />
        </div>

        {/* Functional Requirements */}
        <div className="md:col-span-2 space-y-1.5">
          <label
            htmlFor="brief-functional"
            className="block text-xs font-semibold text-slate-700"
          >
            Functional Requirements (one per line)
          </label>
          <textarea
            id="brief-functional"
            rows={3}
            placeholder="To be confirmed"
            value={brief.functionalRequirements.join("\n")}
            onChange={(e) =>
              updateField("functionalRequirements", linesToArray(e.target.value))
            }
            className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm leading-relaxed text-slate-800 focus:border-blue-600 focus:outline-none"
          />
        </div>

        {/* Design Requirements */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="brief-design"
              className="text-xs font-semibold text-slate-700"
            >
              Design Requirements
            </label>
            {isUnconfirmed(brief.designRequirements) && (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-800">
                <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                Unresolved details
              </span>
            )}
          </div>
          <textarea
            id="brief-design"
            rows={2}
            value={brief.designRequirements}
            onChange={(e) => updateField("designRequirements", e.target.value)}
            className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm leading-relaxed text-slate-800 focus:border-blue-600 focus:outline-none"
          />
        </div>

        {/* Technical Requirements */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="brief-technical"
              className="text-xs font-semibold text-slate-700"
            >
              Technical Requirements
            </label>
            {isUnconfirmed(brief.technicalRequirements) && (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-800">
                <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                Unresolved details
              </span>
            )}
          </div>
          <textarea
            id="brief-technical"
            rows={2}
            value={brief.technicalRequirements}
            onChange={(e) => updateField("technicalRequirements", e.target.value)}
            className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm leading-relaxed text-slate-800 focus:border-blue-600 focus:outline-none"
          />
        </div>

        {/* Timeline & Milestones */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="brief-timeline"
              className="text-xs font-semibold text-slate-700"
            >
              Timeline and Milestones
            </label>
            {isUnconfirmed(brief.timelineAndMilestones) && (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-800">
                <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                To be confirmed
              </span>
            )}
          </div>
          <textarea
            id="brief-timeline"
            rows={2}
            value={brief.timelineAndMilestones}
            onChange={(e) => updateField("timelineAndMilestones", e.target.value)}
            className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm leading-relaxed text-slate-800 focus:border-blue-600 focus:outline-none"
          />
        </div>

        {/* Budget & Constraints */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="brief-budget"
              className="text-xs font-semibold text-slate-700"
            >
              Budget and Constraints
            </label>
            {isUnconfirmed(brief.budgetAndConstraints) && (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-800">
                <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                To be confirmed
              </span>
            )}
          </div>
          <textarea
            id="brief-budget"
            rows={2}
            value={brief.budgetAndConstraints}
            onChange={(e) => updateField("budgetAndConstraints", e.target.value)}
            className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm leading-relaxed text-slate-800 focus:border-blue-600 focus:outline-none"
          />
        </div>

        {/* Target Audience */}
        <div className="space-y-1.5">
          <label
            htmlFor="brief-audience"
            className="block text-xs font-semibold text-slate-700"
          >
            Target Audience
          </label>
          <textarea
            id="brief-audience"
            rows={2}
            value={brief.targetAudience}
            onChange={(e) => updateField("targetAudience", e.target.value)}
            className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm leading-relaxed text-slate-800 focus:border-blue-600 focus:outline-none"
          />
        </div>

        {/* Unresolved Decisions */}
        <div className="space-y-1.5">
          <label
            htmlFor="brief-unresolved"
            className="block text-xs font-semibold text-slate-700"
          >
            Unresolved Decisions (one per line)
          </label>
          <textarea
            id="brief-unresolved"
            rows={3}
            value={brief.unresolvedImplementationTasks.join("\n")}
            onChange={(e) =>
              updateField(
                "unresolvedImplementationTasks",
                linesToArray(e.target.value)
              )
            }
            className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm leading-relaxed text-slate-800 focus:border-blue-600 focus:outline-none"
          />
        </div>
      </div>
    </section>
  );
}
