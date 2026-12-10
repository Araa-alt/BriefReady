import {
  AlertTriangle,
  CheckCircle2,
  FileText,
  Gauge,
  HelpCircle,
} from "lucide-react";
import type { BriefReadyAnalysis } from "../engine/schema";
import { CATEGORY_LABELS } from "../lib/formatters";

interface AnalysisFindingsProps {
  analysis: BriefReadyAnalysis;
  originalRequest: string;
}

export function AnalysisFindings({
  analysis,
  originalRequest,
}: AnalysisFindingsProps) {
  return (
    <section id="findings" aria-labelledby="findings-heading" className="space-y-6">
      <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h2 id="findings-heading" className="text-xl font-semibold text-slate-900">
            Requirements Analysis
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Verified statements separated from ambiguity, unstated project decisions, and unmeasured expressions.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 tabular-nums">
          <span className="font-medium text-emerald-800">
            {analysis.confirmedRequirements.length} Confirmed
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-medium text-amber-800">
            {analysis.unclearRequirements.length} Unclear
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-medium text-rose-800">
            {analysis.missingInformation.length} Missing
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-medium text-slate-700">
            {analysis.vagueLanguage.length} Vague terms
          </span>
        </div>
      </div>

      {/* Reference Original Request */}
      <details className="rounded-xl border border-slate-200 bg-white">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-3.5 text-sm font-medium text-slate-800 hover:bg-slate-50">
          <span className="inline-flex items-center gap-2">
            <FileText className="h-4 w-4 text-slate-500" aria-hidden="true" />
            Original Client Request Reference
          </span>
          <span className="text-xs text-slate-500 tabular-nums">
            {originalRequest.length} characters · Click to expand
          </span>
        </summary>
        <div className="border-t border-slate-200 px-5 py-4">
          <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-700 font-mono">
            {originalRequest}
          </p>
        </div>
      </details>

      {/* 1. Confirmed Requirements & 2. Unclear Requirements */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* 1. Confirmed Requirements */}
        <article className="rounded-xl border border-emerald-200 bg-white overflow-hidden">
          <header className="flex items-center justify-between gap-3 border-b border-emerald-200 bg-emerald-50/70 px-5 py-3.5">
            <div className="flex items-center gap-2.5">
              <CheckCircle2
                className="h-4 w-4 text-emerald-700 shrink-0"
                aria-hidden="true"
              />
              <h3 className="text-sm font-semibold text-emerald-950">
                1. Confirmed Requirements
              </h3>
            </div>
            <span className="text-xs font-medium text-emerald-800 tabular-nums">
              Confirmed · {analysis.confirmedRequirements.length}
            </span>
          </header>

          {analysis.confirmedRequirements.length === 0 ? (
            <div className="px-5 py-6 text-sm text-slate-600">
              No explicitly confirmed requirements were stated without contradiction in this request.
            </div>
          ) : (
            <ul className="divide-y divide-slate-200">
              {analysis.confirmedRequirements.map((item, idx) => (
                <li key={idx} className="px-5 py-4 space-y-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-emerald-800 font-medium">
                    <span>Confirmed</span>
                    <span aria-hidden="true">·</span>
                    <span className="text-slate-600">
                      {CATEGORY_LABELS[item.category]}
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-slate-900">
                    {item.requirement}
                  </p>
                  <p className="text-xs leading-relaxed text-slate-600">
                    {item.explanation}
                  </p>
                  <p className="pt-1 text-xs text-slate-700">
                    <span className="font-medium text-slate-500">Evidence: </span>
                    <span className="font-mono text-slate-800">
                      “{item.exactSupportingPhrase}”
                    </span>
                  </p>
                </li>
              ))}
            </ul>
          )}
        </article>

        {/* 2. Unclear Requirements */}
        <article className="rounded-xl border border-amber-200 bg-white overflow-hidden">
          <header className="flex items-center justify-between gap-3 border-b border-amber-200 bg-amber-50/70 px-5 py-3.5">
            <div className="flex items-center gap-2.5">
              <AlertTriangle
                className="h-4 w-4 text-amber-700 shrink-0"
                aria-hidden="true"
              />
              <h3 className="text-sm font-semibold text-amber-950">
                2. Unclear Requirements
              </h3>
            </div>
            <span className="text-xs font-medium text-amber-800 tabular-nums">
              Unclear · {analysis.unclearRequirements.length}
            </span>
          </header>

          {analysis.unclearRequirements.length === 0 ? (
            <div className="px-5 py-6 text-sm text-slate-600">
              No ambiguous or contradictory statements detected.
            </div>
          ) : (
            <ul className="divide-y divide-slate-200">
              {analysis.unclearRequirements.map((item, idx) => (
                <li key={idx} className="px-5 py-4 space-y-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-amber-800 font-medium">
                    <span>Unclear</span>
                    <span aria-hidden="true">·</span>
                    <span className="text-slate-600">
                      {CATEGORY_LABELS[item.category]}
                    </span>
                  </div>
                  <p className="text-xs text-slate-700">
                    <span className="font-medium text-slate-500">
                      Original statement:{" "}
                    </span>
                    <span className="font-mono text-slate-900">
                      “{item.originalStatement}”
                    </span>
                  </p>
                  <p className="text-xs text-slate-700">
                    <span className="font-medium text-slate-500">
                      Supporting phrase:{" "}
                    </span>
                    <span className="font-mono text-slate-800">
                      “{item.exactSupportingPhrase}”
                    </span>
                  </p>
                  <p className="text-sm text-slate-800">
                    <span className="font-semibold text-slate-900">What is unclear: </span>
                    {item.whatIsUnclear}
                  </p>
                  <p className="text-xs leading-relaxed text-slate-600">
                    <span className="font-semibold text-slate-800">
                      Needs clarification:{" "}
                    </span>
                    {item.whatNeedsClarification}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </article>
      </div>

      {/* 3. Missing Information & 4. Vague Language */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* 3. Missing Information */}
        <article className="rounded-xl border border-rose-200 bg-white overflow-hidden">
          <header className="flex items-center justify-between gap-3 border-b border-rose-200 bg-rose-50/70 px-5 py-3.5">
            <div className="flex items-center gap-2.5">
              <HelpCircle
                className="h-4 w-4 text-rose-700 shrink-0"
                aria-hidden="true"
              />
              <h3 className="text-sm font-semibold text-rose-950">
                3. Missing Information
              </h3>
            </div>
            <span className="text-xs font-medium text-rose-800 tabular-nums">
              Missing · {analysis.missingInformation.length}
            </span>
          </header>

          <div className="border-b border-slate-100 bg-slate-50/60 px-5 py-2.5 text-xs text-slate-600">
            Unspecified decisions identified by analysis (not assumed to be mandatory features).
          </div>

          {analysis.missingInformation.length === 0 ? (
            <div className="px-5 py-6 text-sm text-slate-600">
              No critical missing project decisions detected.
            </div>
          ) : (
            <ul className="divide-y divide-slate-200">
              {analysis.missingInformation.map((item, idx) => (
                <li key={idx} className="px-5 py-4 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-rose-800 font-medium">
                    <span>Missing</span>
                    <span aria-hidden="true">·</span>
                    <span className="text-slate-600">
                      {CATEGORY_LABELS[item.category]}
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-slate-900">
                    {item.missingDetail}
                  </p>
                  <p className="text-xs leading-relaxed text-slate-600">
                    <span className="font-semibold text-slate-800">Why it matters: </span>
                    {item.whyItMatters}
                  </p>
                  <p className="text-xs leading-relaxed text-slate-700">
                    <span className="font-semibold text-slate-800">
                      Suggested clarification:{" "}
                    </span>
                    {item.suggestedClarification}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </article>

        {/* 4. Vague Language */}
        <article className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          <header className="flex items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 px-5 py-3.5">
            <div className="flex items-center gap-2.5">
              <Gauge
                className="h-4 w-4 text-slate-700 shrink-0"
                aria-hidden="true"
              />
              <h3 className="text-sm font-semibold text-slate-900">
                4. Vague Language
              </h3>
            </div>
            <span className="text-xs font-medium text-slate-700 tabular-nums">
              Needs metrics · {analysis.vagueLanguage.length}
            </span>
          </header>

          {analysis.vagueLanguage.length === 0 ? (
            <div className="px-5 py-6 text-sm text-slate-600">
              No subjective or unmeasurable buzzwords detected.
            </div>
          ) : (
            <ul className="divide-y divide-slate-200">
              {analysis.vagueLanguage.map((item, idx) => (
                <li key={idx} className="px-5 py-4 space-y-1.5">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="text-sm font-semibold text-slate-900 font-mono">
                      “{item.term}”
                    </p>
                    <span className="text-xs font-medium text-slate-500">
                      Unmeasured expression
                    </span>
                  </div>
                  <p className="text-xs text-slate-600">
                    <span className="font-medium text-slate-500">In context: </span>
                    <span className="font-mono text-slate-800">
                      “{item.exactSupportingPhrase}”
                    </span>
                  </p>
                  <p className="text-xs leading-relaxed text-slate-700">
                    <span className="font-semibold text-slate-900">
                      Stated intention:{" "}
                    </span>
                    {item.clientIntention}
                  </p>
                  <p className="text-xs leading-relaxed text-slate-600">
                    <span className="font-semibold text-slate-800">
                      Needs measurable criteria:{" "}
                    </span>
                    {item.missingMeasurableCriteria}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </article>
      </div>
    </section>
  );
}
