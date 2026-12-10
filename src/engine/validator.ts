import { BriefReadyAnalysisSchema, type BriefReadyAnalysis } from "./schema.ts";

export interface QuoteAuditIssue {
  section:
    | "confirmedRequirements"
    | "unclearRequirements"
    | "vagueLanguage"
    | "deliverablesChecklist";
  index: number;
  field: "exactSupportingPhrase" | "originalStatement" | "term";
  quotedText: string;
  exactMatch: boolean;
  caseInsensitiveMatch: boolean;
}

export interface ValidationReport {
  schemaValid: boolean;
  hasMarkdownFences: boolean;
  quoteAuditPassed: boolean;
  quoteAuditIssues: QuoteAuditIssue[];
  zodErrors: string[];
}

export function validateBriefReadyOutput(
  rawText: string,
  originalRequest: string
): {
  analysis: BriefReadyAnalysis | null;
  report: ValidationReport;
} {
  const trimmed = rawText.trim();
  const hasMarkdownFences = /^```/m.test(trimmed) || /```$/m.test(trimmed);

  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch (err) {
    return {
      analysis: null,
      report: {
        schemaValid: false,
        hasMarkdownFences,
        quoteAuditPassed: false,
        quoteAuditIssues: [],
        zodErrors: [
          `Invalid JSON: ${err instanceof Error ? err.message : String(err)}`,
        ],
      },
    };
  }

  const zodResult = BriefReadyAnalysisSchema.safeParse(parsed);
  if (!zodResult.success) {
    return {
      analysis: null,
      report: {
        schemaValid: false,
        hasMarkdownFences,
        quoteAuditPassed: false,
        quoteAuditIssues: [],
        zodErrors: zodResult.error.issues.map(
          (i) => `${i.path.join(".")}: ${i.message}`
        ),
      },
    };
  }

  const data = zodResult.data;
  const issues: QuoteAuditIssue[] = [];
  const lowerRequest = originalRequest.toLowerCase();

  const checkQuote = (
    section: QuoteAuditIssue["section"],
    index: number,
    field: QuoteAuditIssue["field"],
    quotedText: string
  ) => {
    const exactMatch = originalRequest.includes(quotedText);
    if (!exactMatch) {
      issues.push({
        section,
        index,
        field,
        quotedText,
        exactMatch: false,
        caseInsensitiveMatch: lowerRequest.includes(quotedText.toLowerCase()),
      });
    }
  };

  data.confirmedRequirements.forEach((item, idx) => {
    checkQuote("confirmedRequirements", idx, "exactSupportingPhrase", item.exactSupportingPhrase);
  });

  data.unclearRequirements.forEach((item, idx) => {
    checkQuote("unclearRequirements", idx, "originalStatement", item.originalStatement);
    checkQuote("unclearRequirements", idx, "exactSupportingPhrase", item.exactSupportingPhrase);
  });

  data.vagueLanguage.forEach((item, idx) => {
    checkQuote("vagueLanguage", idx, "term", item.term);
    checkQuote("vagueLanguage", idx, "exactSupportingPhrase", item.exactSupportingPhrase);
  });

  data.deliverablesChecklist.forEach((item, idx) => {
    checkQuote("deliverablesChecklist", idx, "exactSupportingPhrase", item.exactSupportingPhrase);
  });

  return {
    analysis: data,
    report: {
      schemaValid: true,
      hasMarkdownFences,
      quoteAuditPassed: issues.length === 0,
      quoteAuditIssues: issues,
      zodErrors: [],
    },
  };
}
