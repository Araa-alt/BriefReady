import type { BriefReadyAnalysis } from "../engine/schema";

export type EditableProjectBrief = BriefReadyAnalysis["draftProjectBrief"];

export const CATEGORY_LABELS: Record<
  BriefReadyAnalysis["confirmedRequirements"][number]["category"],
  string
> = {
  business_goal: "Business Goal",
  high_level_deliverable: "High-Level Deliverable",
  functional_requirement: "Functional Requirement",
  design_requirement: "Design Requirement",
  technical_requirement: "Technical Requirement",
  project_constraint: "Constraint & Deadline",
};

export const MISSING_URGENCY_LABELS: Record<
  BriefReadyAnalysis["missingInformation"][number]["urgency"],
  { label: string; description: string }
> = {
  blocking: {
    label: "Blocking Decision",
    description: "Must be resolved before scope or development can proceed",
  },
  important: {
    label: "Important Decision",
    description: "Needed for implementation planning",
  },
  optional: {
    label: "Optional Decision",
    description: "Can be decided later",
  },
};

export function formatProjectBriefText(brief: EditableProjectBrief): string {
  const formatList = (items: string[]) =>
    items.length > 0 ? items.map((item) => `- ${item}`).join("\n") : "- To be confirmed";

  return [
    `PROJECT BRIEF: ${brief.projectTitle || "To be confirmed"}`,
    "",
    "PROJECT OVERVIEW",
    brief.projectSummary || "To be confirmed",
    "",
    "BUSINESS GOALS (Confirmed)",
    formatList(brief.businessGoals),
    "",
    "INFERRED BUSINESS OBJECTIVES (Not Explicitly Stated — To Be Confirmed)",
    brief.inferredBusinessObjectives.length > 0
      ? brief.inferredBusinessObjectives.map((item) => `- ${item}`).join("\n")
      : "- None inferred",
    "",
    "CONFIRMED DELIVERABLES",
    formatList(brief.highLevelDeliverables),
    "",
    "FUNCTIONAL REQUIREMENTS",
    formatList(brief.functionalRequirements),
    "",
    "DESIGN REQUIREMENTS",
    brief.designRequirements || "To be confirmed",
    "",
    "TECHNICAL REQUIREMENTS",
    brief.technicalRequirements || "To be confirmed",
    "",
    "TARGET AUDIENCE",
    brief.targetAudience || "To be confirmed",
    "",
    "TIMELINE AND MILESTONES",
    brief.timelineAndMilestones || "To be confirmed",
    "",
    "BUDGET AND CONSTRAINTS",
    brief.budgetAndConstraints || "To be confirmed",
    "",
    "UNRESOLVED DECISIONS",
    formatList(brief.unresolvedImplementationTasks),
  ].join("\n");
}

export function formatDeliverablesText(
  deliverables: BriefReadyAnalysis["deliverablesChecklist"],
  checkedMap: Record<number, boolean>
): string {
  if (deliverables.length === 0) {
    return "DELIVERABLES CHECKLIST\nNo confirmed deliverables were explicitly specified in the client request.";
  }

  const lines = ["DELIVERABLES CHECKLIST (CONFIRMED ONLY)", ""];
  deliverables.forEach((item, index) => {
    const mark = checkedMap[index] ? "x" : " ";
    const scopeLabel = item.granularity === "high_level" ? "High-level" : "Detailed";
    lines.push(`[${mark}] ${item.deliverable} (${scopeLabel} · Confirmed)`);
    lines.push(`    Evidence: "${item.exactSupportingPhrase}"`);
    if (item.unresolvedImplementationTasks.length > 0) {
      lines.push(
        `    Unresolved decisions: ${item.unresolvedImplementationTasks.join("; ")}`
      );
    }
  });
  return lines.join("\n");
}

export function formatClientQuestionsText(
  questions: BriefReadyAnalysis["clientQuestions"]
): string {
  if (questions.length === 0) {
    return "CLIENT CLARIFICATION QUESTIONS\nNo outstanding clarification questions.";
  }

  const groups: Array<{ priority: "high" | "medium" | "low"; heading: string }> = [
    { priority: "high", heading: "HIGH PRIORITY (Scope & Start Blockers)" },
    { priority: "medium", heading: "MEDIUM PRIORITY (Implementation Details)" },
    { priority: "low", heading: "LOW PRIORITY (Refinements Later)" },
  ];

  const lines = ["CLIENT CLARIFICATION QUESTIONS", ""];
  for (const group of groups) {
    const items = questions.filter((q) => q.priority === group.priority);
    if (items.length === 0) continue;
    lines.push(group.heading);
    items.forEach((q, idx) => {
      lines.push(`${idx + 1}. ${q.question}`);
      lines.push(`   Reason: ${q.reason} (${q.relatedCategory})`);
    });
    lines.push("");
  }
  return lines.join("\n").trim();
}

export function formatCompleteOutputText(
  analysis: BriefReadyAnalysis,
  editedBrief: EditableProjectBrief,
  checkedMap: Record<number, boolean>,
  originalRequest: string
): string {
  const sections: string[] = [
    "BRIEFREADY ANALYSIS REPORT",
    "=========================",
    "",
    formatProjectBriefText(editedBrief),
    "",
    "-------------------------",
    "",
    formatDeliverablesText(analysis.deliverablesChecklist, checkedMap),
    "",
    "-------------------------",
    "",
    formatClientQuestionsText(analysis.clientQuestions),
    "",
    "-------------------------",
    "",
    "CONFIRMED REQUIREMENTS",
    analysis.confirmedRequirements.length > 0
      ? analysis.confirmedRequirements
          .map(
            (r) =>
              `- [${CATEGORY_LABELS[r.category]}] ${r.requirement}\n  Evidence: "${r.exactSupportingPhrase}"\n  Note: ${r.explanation}`
          )
          .join("\n")
      : "- None explicitly confirmed.",
    "",
    "UNCLEAR REQUIREMENTS",
    analysis.unclearRequirements.length > 0
      ? analysis.unclearRequirements
          .map(
            (u) =>
              `- [${CATEGORY_LABELS[u.category]}] "${u.originalStatement}"\n  Supporting phrase: "${u.exactSupportingPhrase}"\n  Unclear: ${u.whatIsUnclear}\n  Needs clarification: ${u.whatNeedsClarification}`
          )
          .join("\n")
      : "- None identified.",
    "",
    "MISSING INFORMATION (Unstated Decisions — Not Assumed Features)",
    analysis.missingInformation.length > 0
      ? analysis.missingInformation
          .map(
            (m) =>
              `- [${MISSING_URGENCY_LABELS[m.urgency].label} · ${CATEGORY_LABELS[m.category]}] ${m.missingDetail}\n  Why it matters: ${m.whyItMatters}\n  Suggested clarification: ${m.suggestedClarification}`
          )
          .join("\n")
      : "- None identified.",
    "",
    "VAGUE LANGUAGE",
    analysis.vagueLanguage.length > 0
      ? analysis.vagueLanguage
          .map(
            (v) =>
              `- "${v.term}" (in "${v.exactSupportingPhrase}")\n  Client intention: ${v.clientIntention}\n  Missing measurable criteria: ${v.missingMeasurableCriteria}`
          )
          .join("\n")
      : "- None identified.",
    "",
    "-------------------------",
    "",
    "ORIGINAL CLIENT REQUEST",
    originalRequest,
  ];

  return sections.join("\n");
}
