import { GoogleGenAI, ThinkingLevel } from "@google/genai";
import { BRIEF_READY_SYSTEM_INSTRUCTION, buildAnalysisPrompt } from "./prompt.ts";
import { BRIEF_READY_RESPONSE_SCHEMA, type BriefReadyAnalysis } from "./schema.ts";
import { validateBriefReadyOutput, type ValidationReport } from "./validator.ts";

let cachedClient: GoogleGenAI | null = null;

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey.trim() === "" || apiKey === "MY_GEMINI_API_KEY") {
    throw new EngineError(
      "GEMINI_API_KEY is not configured on the server. Add it in Settings > Secrets.",
      500,
      "MISSING_API_KEY"
    );
  }
  if (!cachedClient) {
    cachedClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return cachedClient;
}

export class EngineError extends Error {
  statusCode: number;
  code: string;

  constructor(message: string, statusCode = 500, code = "ENGINE_ERROR") {
    super(message);
    this.name = "EngineError";
    this.statusCode = statusCode;
    this.code = code;
  }
}

export interface AnalyzeRequestResult {
  originalRequest: string;
  rawJson: string;
  analysis: BriefReadyAnalysis;
  validation: ValidationReport;
  model: string;
  durationMs: number;
}

async function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isUnavailable503(err: unknown): boolean {
  const message = err instanceof Error ? err.message : String(err);
  return message.includes("503") || message.includes("UNAVAILABLE");
}

function isQuota429(err: unknown): boolean {
  const message = err instanceof Error ? err.message : String(err);
  return message.includes("429") || message.includes("RESOURCE_EXHAUSTED");
}

function isRetryableError(err: unknown): boolean {
  const message = err instanceof Error ? err.message : String(err);
  return (
    isUnavailable503(err) ||
    isQuota429(err) ||
    message.includes("500") ||
    message.includes("ETIMEDOUT") ||
    message.includes("ECONNRESET")
  );
}

function classifyGeminiError(err: unknown): EngineError {
  if (err instanceof EngineError) return err;
  const message = err instanceof Error ? err.message : String(err);

  if (message.includes("API_KEY_INVALID") || message.includes("PERMISSION_DENIED") || message.includes("403")) {
    return new EngineError(
      "Gemini API authentication failed. Please verify GEMINI_API_KEY in Settings > Secrets.",
      502,
      "UPSTREAM_AUTH_ERROR"
    );
  }
  if (isQuota429(err)) {
    return new EngineError(
      "Gemini API rate limit or quota exceeded. Please wait a moment and try again.",
      429,
      "RATE_LIMIT_EXCEEDED"
    );
  }
  if (isUnavailable503(err)) {
    return new EngineError(
      "The AI model is temporarily experiencing high demand. Please retry in a few seconds.",
      503,
      "UPSTREAM_UNAVAILABLE"
    );
  }
  if (message.includes("TIMED_OUT")) {
    return new EngineError(
      "The analysis request timed out waiting for the AI service. Please try again.",
      504,
      "UPSTREAM_TIMEOUT"
    );
  }
  return new EngineError(message || "Analysis engine failed.", 502, "UPSTREAM_ERROR");
}

async function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error("TIMED_OUT")), timeoutMs);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function callModel(
  ai: GoogleGenAI,
  model: string,
  contents: string,
  timeoutMs: number
): Promise<string> {
  const isGemini4 = model.startsWith("gemini-4-");
  const response = await withTimeout(
    ai.models.generateContent({
      model,
      contents,
      config: {
        systemInstruction: BRIEF_READY_SYSTEM_INSTRUCTION,
        responseMimeType: "application/json",
        responseSchema: BRIEF_READY_RESPONSE_SCHEMA,
        seed: 42,
        ...(isGemini4
          ? { thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM } }
          : {}),
      },
    }),
    timeoutMs
  );

  const rawJson = (response.text ?? "").trim();
  if (!rawJson) {
    throw new EngineError(`Model ${model} returned an empty response.`, 502, "EMPTY_RESPONSE");
  }
  return rawJson;
}

const GENERIC_DELIVERABLE_WORDS = new Set([
  "website",
  "websites",
  "site",
  "sites",
  "page",
  "pages",
  "section",
  "sections",
  "area",
  "areas",
  "content",
  "development",
  "design",
  "build",
  "with",
  "and",
  "the",
  "for",
  "from",
  "that",
  "must",
  "need",
  "needs",
  "required",
  "represented",
  "confirmed",
  "separate",
  "containing",
  "including",
  "featuring",
  "specified",
  "deliverable",
  "deliverables",
  "new",
  "five",
  "single",
  "multi",
  "high",
  "level",
  "full",
  "complete",
  "overview",
]);

function extractComponentKeywords(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !GENERIC_DELIVERABLE_WORDS.has(w));
}

function phrasesOverlap(a: string, b: string): boolean {
  const normA = a.trim().toLowerCase();
  const normB = b.trim().toLowerCase();
  if (!normA || !normB) return false;
  return normA === normB || normA.includes(normB) || normB.includes(normA);
}

function isSameCoreWebsiteDeliverable(
  aText: string,
  aPhrase: string,
  bText: string,
  bPhrase: string
): boolean {
  const aLower = aText.toLowerCase();
  const bLower = bText.toLowerCase();
  const bothMentionWebsite =
    (aLower.includes("website") || aLower.includes("site")) &&
    (bLower.includes("website") || bLower.includes("site"));
  return bothMentionWebsite && phrasesOverlap(aPhrase, bPhrase);
}

function normalizeConsistency(analysis: BriefReadyAnalysis): BriefReadyAnalysis {
  const confirmedDeliverables = analysis.confirmedRequirements.filter(
    (r) => r.category === "high_level_deliverable"
  );

  // 1. Deduplicate checklist entries whose components or overarching website scope are already covered
  const rawChecklist = analysis.deliverablesChecklist.map((item) => ({
    ...item,
    unresolvedImplementationTasks: [...item.unresolvedImplementationTasks],
  }));
  const highLevelParents = rawChecklist.filter(
    (item) =>
      item.granularity === "high_level" &&
      (extractComponentKeywords(item.deliverable).length >= 2 ||
        item.deliverable.toLowerCase().includes("website"))
  );

  const checklist: BriefReadyAnalysis["deliverablesChecklist"] = [];
  for (const item of rawChecklist) {
    const itemKeywords = extractComponentKeywords(item.deliverable);
    const parentMatch = highLevelParents.find((parent) => {
      if (parent === item) return false;
      if (
        item.granularity === "high_level" &&
        isSameCoreWebsiteDeliverable(
          parent.deliverable,
          parent.exactSupportingPhrase,
          item.deliverable,
          item.exactSupportingPhrase
        )
      ) {
        // Keep the richer parent entry and fold any extra tasks into it
        return (
          parent.deliverable.length > item.deliverable.length ||
          (parent.deliverable.length === item.deliverable.length &&
            rawChecklist.indexOf(parent) < rawChecklist.indexOf(item))
        );
      }
      const parentKeywords = new Set(extractComponentKeywords(parent.deliverable));
      if (itemKeywords.length === 0) {
        return item.exactSupportingPhrase === parent.exactSupportingPhrase;
      }
      const overlapCount = itemKeywords.filter((k) => parentKeywords.has(k)).length;
      return overlapCount > 0 && overlapCount === itemKeywords.length;
    });

    if (parentMatch) {
      const existingTasks = new Set(
        parentMatch.unresolvedImplementationTasks.map((t) => t.toLowerCase())
      );
      for (const task of item.unresolvedImplementationTasks) {
        if (!existingTasks.has(task.toLowerCase())) {
          parentMatch.unresolvedImplementationTasks.push(task);
          existingTasks.add(task.toLowerCase());
        }
      }
      continue;
    }

    const alreadyDuplicate = checklist.some(
      (existing) =>
        existing.deliverable.toLowerCase() === item.deliverable.toLowerCase()
    );
    if (!alreadyDuplicate) {
      checklist.push(item);
    }
  }

  // 2. Ensure every confirmed high-level deliverable appears in deliverablesChecklist without duplicating covered components
  for (const item of confirmedDeliverables) {
    const reqNorm = item.requirement.toLowerCase();
    const reqKeywords = extractComponentKeywords(item.requirement);

    const alreadyPresent = checklist.some((c) => {
      const delivNorm = c.deliverable.toLowerCase();
      if (
        delivNorm === reqNorm ||
        delivNorm.includes(reqNorm) ||
        reqNorm.includes(delivNorm)
      ) {
        return true;
      }
      if (
        c.granularity === "high_level" &&
        isSameCoreWebsiteDeliverable(
          c.deliverable,
          c.exactSupportingPhrase,
          item.requirement,
          item.exactSupportingPhrase
        )
      ) {
        return true;
      }
      if (reqKeywords.length === 0 && reqNorm.includes("website") && delivNorm.includes("website")) {
        return true;
      }
      const delivKeywords = new Set(extractComponentKeywords(c.deliverable));
      if (reqKeywords.length > 0) {
        const coveredCount = reqKeywords.filter((k) => delivKeywords.has(k)).length;
        if (coveredCount === reqKeywords.length) {
          return true;
        }
      }
      return false;
    });

    if (!alreadyPresent) {
      checklist.push({
        deliverable: item.requirement,
        granularity: "high_level",
        status: "confirmed",
        exactSupportingPhrase: item.exactSupportingPhrase,
        unresolvedImplementationTasks: [
          "Architecture and detailed implementation scope to be confirmed",
        ],
      });
    }
  }

  // 2. Ensure draftProjectBrief captures confirmed items and defaults empty text fields to "To be confirmed"
  const brief = { ...analysis.draftProjectBrief };
  if (brief.highLevelDeliverables.length === 0 && checklist.length > 0) {
    brief.highLevelDeliverables = checklist.map((d) => d.deliverable);
  }
  if (brief.businessGoals.length === 0) {
    const confirmedGoals = analysis.confirmedRequirements
      .filter((r) => r.category === "business_goal")
      .map((r) => r.requirement);
    if (confirmedGoals.length > 0) {
      brief.businessGoals = confirmedGoals;
    }
  }
  const explicitGoalSet = new Set(brief.businessGoals.map((g) => g.toLowerCase()));
  brief.inferredBusinessObjectives = (brief.inferredBusinessObjectives ?? [])
    .filter((obj) => !explicitGoalSet.has(obj.toLowerCase()))
    .map((obj) =>
      obj.toLowerCase().includes("inferred")
        ? obj
        : `Inferred (not explicitly stated): ${obj}`
    );

  if (brief.functionalRequirements.length === 0) {
    const confirmedFuncs = analysis.confirmedRequirements
      .filter((r) => r.category === "functional_requirement")
      .map((r) => r.requirement);
    if (confirmedFuncs.length > 0) {
      brief.functionalRequirements = confirmedFuncs;
    }
  }

  const ensureText = (val: string) => (val.trim() ? val : "To be confirmed");
  brief.projectTitle = ensureText(brief.projectTitle);
  brief.projectSummary = ensureText(brief.projectSummary);
  brief.designRequirements = ensureText(brief.designRequirements);
  brief.technicalRequirements = ensureText(brief.technicalRequirements);
  brief.targetAudience = ensureText(brief.targetAudience);
  brief.timelineAndMilestones = ensureText(brief.timelineAndMilestones);
  brief.budgetAndConstraints = ensureText(brief.budgetAndConstraints);

  // 3. Order missingInformation blocking -> important -> optional
  const urgencyRank = { blocking: 0, important: 1, optional: 2 } as const;
  const sortedMissing = [...analysis.missingInformation].sort(
    (a, b) => urgencyRank[a.urgency] - urgencyRank[b.urgency]
  );

  return {
    ...analysis,
    missingInformation: sortedMissing,
    deliverablesChecklist: checklist,
    draftProjectBrief: brief,
  };
}

export async function analyzeClientRequest(
  clientRequest: string,
  options?: {
    maxRetries?: number;
    model?: string;
    allow503Fallback?: boolean;
    allowQuoteRepair?: boolean;
    timeoutMs?: number;
  }
): Promise<AnalyzeRequestResult> {
  const trimmed = clientRequest.trim();
  if (!trimmed) {
    throw new EngineError("Client project request cannot be empty.", 400, "EMPTY_INPUT");
  }

  const ai = getGeminiClient();
  const primaryModel = options?.model ?? "gemini-4-hydrogen";
  const allow503Fallback = options?.allow503Fallback ?? true;
  const allowQuoteRepair = options?.allowQuoteRepair ?? true;
  const maxRetries = options?.maxRetries ?? 1;
  const timeoutMs = options?.timeoutMs ?? 45000;
  const startedAt = Date.now();

  let activeModel = primaryModel;
  let lastError: unknown;
  let promptContents = buildAnalysisPrompt(trimmed);
  let repairedOnce = false;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const rawJson = await callModel(ai, activeModel, promptContents, timeoutMs);
      const { analysis, report } = validateBriefReadyOutput(rawJson, trimmed);

      if (!analysis || !report.schemaValid) {
        throw new EngineError(
          `AI output failed schema validation: ${report.zodErrors.join("; ")}`,
          502,
          "SCHEMA_VALIDATION_FAILED"
        );
      }

      if (!report.quoteAuditPassed && allowQuoteRepair && !repairedOnce) {
        repairedOnce = true;
        const badQuotes = report.quoteAuditIssues
          .map((q) => `- ${q.section}[${q.index}].${q.field}: "${q.quotedText}"`)
          .join("\n");
        promptContents = `${buildAnalysisPrompt(trimmed)}

IMPORTANT CORRECTION:
Your previous JSON had non-verbatim quotations that were NOT exact contiguous substrings of the client request:
${badQuotes}

Fix every listed field by copying the COMPLETE verbatim sentence from inside <<<CLIENT_REQUEST_START>>> ... <<<CLIENT_REQUEST_END>>> without skipping any middle words.`;
        attempt--;
        continue;
      }

      return {
        originalRequest: trimmed,
        rawJson,
        analysis: normalizeConsistency(analysis),
        validation: report,
        model: activeModel,
        durationMs: Date.now() - startedAt,
      };
    } catch (err) {
      lastError = err;
      if (
        allow503Fallback &&
        activeModel === primaryModel &&
        (isUnavailable503(err) || isQuota429(err))
      ) {
        activeModel = "gemini-3.5-flash-lite";
        attempt--;
        continue;
      }
      if (attempt < maxRetries && isRetryableError(err)) {
        await sleep(1000 * Math.pow(2, attempt));
        continue;
      }
      break;
    }
  }

  throw classifyGeminiError(lastError);
}
