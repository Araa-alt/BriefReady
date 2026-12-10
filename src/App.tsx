import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertOctagon,
  ArrowRight,
  Eraser,
  FileCheck2,
  Loader2,
  RefreshCw,
} from "lucide-react";
import { AnalysisFindings } from "./components/AnalysisFindings";
import { CopyButton } from "./components/CopyButton";
import { DeliverablesAndQuestions } from "./components/DeliverablesAndQuestions";
import { ProjectBriefEditor } from "./components/ProjectBriefEditor";
import { ENGINE_TEST_CASES } from "./engine/testCases";
import {
  analyzeProjectRequest,
  type AnalyzeApiResponse,
} from "./lib/api";
import {
  formatCompleteOutputText,
  type EditableProjectBrief,
} from "./lib/formatters";

type ViewSection = "all" | "findings" | "brief" | "deliverables";

export default function App() {
  const [clientRequest, setClientRequest] = useState(
    ENGINE_TEST_CASES[0].clientRequest
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AnalyzeApiResponse | null>(null);
  const [editedBrief, setEditedBrief] = useState<EditableProjectBrief | null>(
    null
  );
  const [checkedDeliverables, setCheckedDeliverables] = useState<
    Record<number, boolean>
  >({});
  const [activeView, setActiveView] = useState<ViewSection>("all");

  const abortControllerRef = useRef<AbortController | null>(null);
  const resultsTopRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  const isBriefEdited = useMemo(() => {
    if (!result || !editedBrief) return false;
    return (
      JSON.stringify(result.analysis.draftProjectBrief) !==
      JSON.stringify(editedBrief)
    );
  }, [result, editedBrief]);

  async function handleAnalyse(textOverride?: string) {
    const textToAnalyze = textOverride ?? clientRequest;
    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setLoading(true);
    setError(null);

    try {
      const response = await analyzeProjectRequest(
        textToAnalyze,
        controller.signal
      );
      setResult(response);
      setEditedBrief(structuredClone(response.analysis.draftProjectBrief));
      setCheckedDeliverables({});
      setActiveView("all");

      window.requestAnimationFrame(() => {
        resultsTopRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      });
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        return;
      }
      setError(
        err instanceof Error
          ? err.message
          : "An unexpected error occurred while analysing the request."
      );
    } finally {
      setLoading(false);
    }
  }

  function handleLoadSample(sampleText: string) {
    setClientRequest(sampleText);
    setError(null);
  }

  function handleClear() {
    abortControllerRef.current?.abort();
    setClientRequest("");
    setError(null);
    setResult(null);
    setEditedBrief(null);
    setCheckedDeliverables({});
  }

  function handleResetBrief() {
    if (!result) return;
    setEditedBrief(structuredClone(result.analysis.draftProjectBrief));
  }

  function handleToggleDeliverable(index: number) {
    setCheckedDeliverables((prev) => ({
      ...prev,
      [index]: !prev[index],
    }));
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Three-Zone Top Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-4 py-3.5 sm:px-6">
          {/* Zone 1: Brand Wordmark */}
          <a
            href="#analyze"
            className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            BriefReady
          </a>

          {/* Zone 2: Clean Single-Line Nav Links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
          >
            <a
              href="#analyze"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Analyse
            </a>
            <a
              href="#findings"
              onClick={() => setActiveView("all")}
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Findings
            </a>
            <a
              href="#project-brief"
              onClick={() => setActiveView("all")}
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Project Brief
            </a>
            <a
              href="#checklist-questions"
              onClick={() => setActiveView("all")}
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Checklist &amp; Questions
            </a>
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="flex items-center shrink-0">
            {result && editedBrief ? (
              <CopyButton
                variant="primary"
                label="Copy Complete Output"
                copiedLabel="Copied All"
                getText={() =>
                  formatCompleteOutputText(
                    result.analysis,
                    editedBrief,
                    checkedDeliverables,
                    result.originalRequest
                  )
                }
              />
            ) : (
              <button
                type="button"
                onClick={() => {
                  const sample = ENGINE_TEST_CASES[0].clientRequest;
                  setClientRequest(sample);
                  handleAnalyse(sample);
                }}
                disabled={loading}
                className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Try Sample</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 space-y-10">
        {/* Intro & Request Input Workspace */}
        <section id="analyze" aria-labelledby="hero-heading" className="space-y-6">
          <div className="max-w-3xl space-y-2">
            <h1
              id="hero-heading"
              className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 [text-wrap:balance]"
            >
              Turn vague requests into clear project briefs.
            </h1>
            <p className="text-sm sm:text-base leading-relaxed text-slate-600">
              Paste a raw client email or chat message below. BriefReady separates explicitly confirmed scope from ambiguous statements, missing technical decisions, and unmeasured buzzwords so you can align before quoting or building.
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
            {/* Workspace Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50/70 px-5 py-3">
              <span className="text-xs font-semibold text-slate-700">
                Client Project Request
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs text-slate-500 mr-1">Load sample:</span>
                {ENGINE_TEST_CASES.map((tc) => (
                  <button
                    key={tc.id}
                    type="button"
                    onClick={() => handleLoadSample(tc.clientRequest)}
                    className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      clientRequest.trim() === tc.clientRequest.trim()
                        ? "bg-slate-900 text-white"
                        : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
                    }`}
                  >
                    {tc.shortTitle}
                  </button>
                ))}
              </div>
            </div>

            <div className="p-5 space-y-4">
              <label htmlFor="client-request-input" className="sr-only">
                Paste client email, brief, or chat message
              </label>
              <textarea
                id="client-request-input"
                rows={6}
                value={clientRequest}
                onChange={(e) => setClientRequest(e.target.value)}
                placeholder="Paste your client's project email, chat thread, or discovery notes here..."
                className="w-full rounded-lg border border-slate-200 bg-slate-50/40 p-4 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none"
              />

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => handleAnalyse()}
                    className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                  >
                    {loading ? (
                      <>
                        <Loader2
                          className="h-4 w-4 animate-spin"
                          aria-hidden="true"
                        />
                        <span>Analysing Request...</span>
                      </>
                    ) : (
                      <>
                        <FileCheck2 className="h-4 w-4" aria-hidden="true" />
                        <span>Analyse Request</span>
                      </>
                    )}
                  </button>

                  {clientRequest.length > 0 && (
                    <button
                      type="button"
                      disabled={loading}
                      onClick={handleClear}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Eraser className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Clear</span>
                    </button>
                  )}
                </div>

                <span className="text-xs text-slate-500 tabular-nums">
                  {clientRequest.trim().length} characters
                </span>
              </div>
            </div>
          </div>

          {/* Error Banner */}
          {error && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-5 py-4 flex flex-wrap items-start justify-between gap-4"
            >
              <div className="flex items-start gap-3">
                <AlertOctagon
                  className="h-5 w-5 text-rose-700 shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-rose-950">
                    Analysis could not be completed
                  </p>
                  <p className="text-xs leading-relaxed text-rose-800">{error}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleAnalyse()}
                disabled={loading || !clientRequest.trim()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-xs font-semibold text-rose-900 hover:bg-rose-100 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Retry</span>
              </button>
            </div>
          )}

          {/* Loading State Skeleton */}
          {loading && (
            <div
              aria-live="polite"
              className="rounded-xl border border-slate-200 bg-white p-6 space-y-4"
            >
              <div className="flex items-center gap-3 text-sm font-medium text-slate-800">
                <Loader2
                  className="h-4 w-4 animate-spin text-blue-600"
                  aria-hidden="true"
                />
                <span>
                  Extracting confirmed requirements, flagging ambiguities, and drafting your brief...
                </span>
              </div>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="h-28 rounded-lg bg-slate-100 animate-pulse" />
                <div className="h-28 rounded-lg bg-slate-100 animate-pulse" />
              </div>
            </div>
          )}
        </section>

        {/* Empty Onboarding State before first run */}
        {!result && !loading && (
          <section
            aria-label="What BriefReady produces"
            className="grid grid-cols-1 gap-4 sm:grid-cols-3"
          >
            <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-1.5">
              <p className="text-sm font-semibold text-slate-900">
                Evidence-Grounded Findings
              </p>
              <p className="text-xs leading-relaxed text-slate-600">
                Every confirmed and unclear item is linked directly to verbatim quotations from the client’s message—never guessed or assumed.
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-1.5">
              <p className="text-sm font-semibold text-slate-900">
                Editable Structured Brief
              </p>
              <p className="text-xs leading-relaxed text-slate-600">
                Separates business goals from functional features and marks every unresolved detail as “To be confirmed” for safe scoping.
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-1.5">
              <p className="text-sm font-semibold text-slate-900">
                Checklist &amp; Client Questions
              </p>
              <p className="text-xs leading-relaxed text-slate-600">
                Produces an interactive deliverables checklist and prioritised discovery questions ready to copy into your email or proposal.
              </p>
            </div>
          </section>
        )}

        {/* Analysis Results Workspace */}
        {result && editedBrief && !loading && (
          <div ref={resultsTopRef} className="space-y-8">
            {/* Workspace Control Strip */}
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white px-5 py-3.5">
              <div
                role="tablist"
                aria-label="Analysis output views"
                className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1"
              >
                {(
                  [
                    { id: "all", label: "All Sections" },
                    { id: "findings", label: "Analysis Findings" },
                    { id: "brief", label: "Project Brief" },
                    { id: "deliverables", label: "Checklist & Questions" },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={activeView === tab.id}
                    onClick={() => setActiveView(tab.id)}
                    className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      activeView === tab.id
                        ? "bg-white text-slate-900 shadow-xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <span className="text-xs text-slate-500 tabular-nums">
                  {result.analysis.deliverablesChecklist.length} Deliverables ·{" "}
                  {result.analysis.clientQuestions.length} Questions
                </span>
                <CopyButton
                  variant="primary"
                  label="Copy Complete Output"
                  copiedLabel="Copied All"
                  getText={() =>
                    formatCompleteOutputText(
                      result.analysis,
                      editedBrief,
                      checkedDeliverables,
                      result.originalRequest
                    )
                  }
                />
              </div>
            </div>

            {(activeView === "all" || activeView === "findings") && (
              <AnalysisFindings
                analysis={result.analysis}
                originalRequest={result.originalRequest}
              />
            )}

            {(activeView === "all" || activeView === "brief") && (
              <ProjectBriefEditor
                brief={editedBrief}
                onChange={setEditedBrief}
                onReset={handleResetBrief}
                isEdited={isBriefEdited}
              />
            )}

            {(activeView === "all" || activeView === "deliverables") && (
              <DeliverablesAndQuestions
                deliverables={result.analysis.deliverablesChecklist}
                questions={result.analysis.clientQuestions}
                checkedMap={checkedDeliverables}
                onToggleDeliverable={handleToggleDeliverable}
              />
            )}
          </div>
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6 text-xs text-slate-500">
          <span>BriefReady — Turn vague requests into clear project briefs.</span>
          <span>Built for freelancers and small development teams.</span>
        </div>
      </footer>
    </div>
  );
}
