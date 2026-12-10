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
  const trimmed = value.trim();
  return trimmed === "" || trimmed.toLowerCase().includes("to be confirmed");
}

function displayListValue(items: string[]): string {
  return items.length > 0 ? items.join("\n") : "To be confirmed";
}

function parseListInput(text: string): string[] {
  const lines = text
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && line.toLowerCase() !== "to be confirmed");
  return lines;
}

function displayTextValue(value: string): string {
  return value.trim().length > 0 ? value : "To be confirmed";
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
            Populated from confirmed information. Unspecified fields are marked “To be confirmed” and all fields are editable.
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
        <div className="md:col-span-2 space-y-2">
          <div className="flex items-center justify-between gap-3">
            <label
              htmlFor="brief-title"
              className="text-xs font-semibold text-slate-700"
            >
              Project Title
            </label>
            {isUnconfirmed(brief.projectTitle) && (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-800">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>To be confirmed</span>
              </span>
            )}
          </div>
          <input
            id="brief-title"
            type="text"
            value={displayTextValue(brief.projectTitle)}
            onChange={(e) => updateField("projectTitle", e.target.value)}
            className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-900 focus:border-blue-600 focus:outline-none"
          />
        </div>

        {/* Project Overview */}
        <div className="md:col-span-2 space-y-2">
          <div className="flex items-center justify-between gap-3">
            <label
              htmlFor="brief-summary"
              className="text-xs font-semibold text-slate-700"
            >
              Project Overview
            </label>
            {isUnconfirmed(brief.projectSummary) && (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-800">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Includes unconfirmed scope</span>
              </span>
            )}
          </div>
          <textarea
            id="brief-summary"
            rows={3}
            value={displayTextValue(brief.projectSummary)}
            onChange={(e) => updateField("projectSummary", e.target.value)}
            className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm leading-relaxed text-slate-800 focus:border-blue-600 focus:outline-none"
          />
        </div>

        {/* Confirmed Business Goals */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-3">
            <label
              htmlFor="brief-goals"
              className="text-xs font-semibold text-slate-700"
            >
              Business Goals (Confirmed)
            </label>
            {brief.businessGoals.length === 0 && (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-800">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Not explicitly stated — To be confirmed</span>
              </span>
            )}
          </div>
          <textarea
            id="brief-goals"
            rows={3}
            value={displayListValue(brief.businessGoals)}
            onChange={(e) => updateField("businessGoals", parseListInput(e.target.value))}
            className={`w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm leading-relaxed focus:border-blue-600 focus:outline-none ${
              brief.businessGoals.length === 0 ? "text-slate-500 italic" : "text-slate-800"
            }`}
          />
        </div>

        {/* Inferred Business Objectives */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-3">
            <label
              htmlFor="brief-inferred-goals"
              className="text-xs font-semibold text-slate-700"
            >
              Inferred Business Objectives
            </label>
            <span className="text-xs font-medium text-slate-500">
              Context-inferred (not confirmed)
            </span>
          </div>
          <textarea
            id="brief-inferred-goals"
            rows={3}
            value={
              brief.inferredBusinessObjectives.length > 0
                ? brief.inferredBusinessObjectives.join("\n")
                : "None inferred — To be confirmed"
            }
            onChange={(e) =>
              updateField(
                "inferredBusinessObjectives",
                parseListInput(e.target.value).filter(
                  (line) => line.toLowerCase() !== "none inferred — to be confirmed"
                )
              )
            }
            className={`w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm leading-relaxed focus:border-blue-600 focus:outline-none ${
              brief.inferredBusinessObjectives.length === 0
                ? "text-slate-500 italic"
                : "text-slate-800"
            }`}
          />
        </div>

        {/* Confirmed Deliverables */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-3">
            <label
              htmlFor="brief-deliverables"
              className="text-xs font-semibold text-slate-700"
            >
              Confirmed Deliverables
            </label>
            {brief.highLevelDeliverables.length === 0 && (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-800">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>To be confirmed</span>
              </span>
            )}
          </div>
          <textarea
            id="brief-deliverables"
            rows={3}
            value={displayListValue(brief.highLevelDeliverables)}
            onChange={(e) =>
              updateField("highLevelDeliverables", parseListInput(e.target.value))
            }
            className={`w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm leading-relaxed focus:border-blue-600 focus:outline-none ${
              brief.highLevelDeliverables.length === 0
                ? "text-slate-500 italic"
                : "text-slate-800"
            }`}
          />
        </div>

        {/* Functional Requirements */}
        <div className="md:col-span-2 space-y-2">
          <div className="flex items-center justify-between gap-3">
            <label
              htmlFor="brief-functional"
              className="text-xs font-semibold text-slate-700"
            >
              Functional Requirements
            </label>
            {brief.functionalRequirements.length === 0 && (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-800">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>To be confirmed</span>
              </span>
            )}
          </div>
          <textarea
            id="brief-functional"
            rows={3}
            value={displayListValue(brief.functionalRequirements)}
            onChange={(e) =>
              updateField("functionalRequirements", parseListInput(e.target.value))
            }
            className={`w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm leading-relaxed focus:border-blue-600 focus:outline-none ${
              brief.functionalRequirements.length === 0
                ? "text-slate-500 italic"
                : "text-slate-800"
            }`}
          />
        </div>

        {/* Design Requirements */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-3">
            <label
              htmlFor="brief-design"
              className="text-xs font-semibold text-slate-700"
            >
              Design Requirements
            </label>
            {isUnconfirmed(brief.designRequirements) && (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-800">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Needs confirmation</span>
              </span>
            )}
          </div>
          <textarea
            id="brief-design"
            rows={2}
            value={displayTextValue(brief.designRequirements)}
            onChange={(e) => updateField("designRequirements", e.target.value)}
            className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm leading-relaxed text-slate-800 focus:border-blue-600 focus:outline-none"
          />
        </div>

        {/* Technical Requirements */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-3">
            <label
              htmlFor="brief-technical"
              className="text-xs font-semibold text-slate-700"
            >
              Technical Requirements
            </label>
            {isUnconfirmed(brief.technicalRequirements) && (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-800">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Needs confirmation</span>
              </span>
            )}
          </div>
          <textarea
            id="brief-technical"
            rows={2}
            value={displayTextValue(brief.technicalRequirements)}
            onChange={(e) => updateField("technicalRequirements", e.target.value)}
            className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm leading-relaxed text-slate-800 focus:border-blue-600 focus:outline-none"
          />
        </div>

        {/* Timeline & Milestones */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-3">
            <label
              htmlFor="brief-timeline"
              className="text-xs font-semibold text-slate-700"
            >
              Timeline and Milestones
            </label>
            {isUnconfirmed(brief.timelineAndMilestones) && (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-800">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>To be confirmed</span>
              </span>
            )}
          </div>
          <textarea
            id="brief-timeline"
            rows={2}
            value={displayTextValue(brief.timelineAndMilestones)}
            onChange={(e) => updateField("timelineAndMilestones", e.target.value)}
            className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm leading-relaxed text-slate-800 focus:border-blue-600 focus:outline-none"
          />
        </div>

        {/* Budget & Constraints */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-3">
            <label
              htmlFor="brief-budget"
              className="text-xs font-semibold text-slate-700"
            >
              Budget and Constraints
            </label>
            {isUnconfirmed(brief.budgetAndConstraints) && (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-800">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>To be confirmed</span>
              </span>
            )}
          </div>
          <textarea
            id="brief-budget"
            rows={2}
            value={displayTextValue(brief.budgetAndConstraints)}
            onChange={(e) => updateField("budgetAndConstraints", e.target.value)}
            className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm leading-relaxed text-slate-800 focus:border-blue-600 focus:outline-none"
          />
        </div>

        {/* Target Audience */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-3">
            <label
              htmlFor="brief-audience"
              className="text-xs font-semibold text-slate-700"
            >
              Target Audience
            </label>
            {brief.targetAudience.toLowerCase().includes("inferred") ? (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-800">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Inferred — verify with client</span>
              </span>
            ) : isUnconfirmed(brief.targetAudience) ? (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-800">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>To be confirmed</span>
              </span>
            ) : null}
          </div>
          <textarea
            id="brief-audience"
            rows={2}
            value={displayTextValue(brief.targetAudience)}
            onChange={(e) => updateField("targetAudience", e.target.value)}
            className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm leading-relaxed text-slate-800 focus:border-blue-600 focus:outline-none"
          />
        </div>

        {/* Unresolved Decisions */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-3">
            <label
              htmlFor="brief-unresolved"
              className="text-xs font-semibold text-slate-700"
            >
              Unresolved Decisions
            </label>
            <span className="text-xs text-slate-500">One item per line</span>
          </div>
          <textarea
            id="brief-unresolved"
            rows={3}
            value={displayListValue(brief.unresolvedImplementationTasks)}
            onChange={(e) =>
              updateField(
                "unresolvedImplementationTasks",
                parseListInput(e.target.value)
              )
            }
            className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm leading-relaxed text-slate-800 focus:border-blue-600 focus:outline-none"
          />
        </div>
      </div>
    </section>
  );
}
