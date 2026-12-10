import { BriefReadyAnalysisSchema, type BriefReadyAnalysis } from "../engine/schema";
import type { ValidationReport } from "../engine/validator";

export interface AnalyzeApiResponse {
  originalRequest: string;
  analysis: BriefReadyAnalysis;
  validation: ValidationReport;
  model: string;
  durationMs: number;
}

export class ApiRequestError extends Error {
  status: number;
  code: string;

  constructor(message: string, status = 0, code = "REQUEST_FAILED") {
    super(message);
    this.name = "ApiRequestError";
    this.status = status;
    this.code = code;
  }
}

export async function analyzeProjectRequest(
  clientRequest: string,
  signal?: AbortSignal
): Promise<AnalyzeApiResponse> {
  const trimmed = clientRequest.trim();
  if (!trimmed) {
    throw new ApiRequestError(
      "Please paste or enter a client project request before clicking Analyse Request.",
      400,
      "EMPTY_INPUT"
    );
  }

  let response: Response;
  try {
    response = await fetch("/api/analyze", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({ clientRequest: trimmed }),
      signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") {
      throw new ApiRequestError("Analysis request was cancelled or timed out.", 408, "ABORTED");
    }
    throw new ApiRequestError(
      "Unable to reach the BriefReady server. Please verify the server is running and check your network connection.",
      0,
      "NETWORK_ERROR"
    );
  }

  const contentType = (response.headers.get("content-type") || "").toLowerCase();
  const rawBody = await response.text();

  if (!contentType.includes("application/json")) {
    const looksLikeHtml =
      rawBody.trimStart().toLowerCase().startsWith("<!doctype") ||
      rawBody.trimStart().toLowerCase().startsWith("<html");

    if (looksLikeHtml) {
      throw new ApiRequestError(
        `The server returned an HTML page (HTTP ${response.status}) instead of JSON from /api/analyze. Check that the Express backend is running and handling API routes.`,
        response.status,
        "HTML_RESPONSE"
      );
    }

    throw new ApiRequestError(
      `Unexpected non-JSON response from server (HTTP ${response.status}, Content-Type: ${contentType || "unknown"}).`,
      response.status,
      "NON_JSON_RESPONSE"
    );
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawBody);
  } catch {
    throw new ApiRequestError(
      `Server returned malformed JSON (HTTP ${response.status}). Please try again.`,
      response.status,
      "MALFORMED_JSON"
    );
  }

  if (!response.ok) {
    const errorPayload = parsed as { error?: string; code?: string };
    throw new ApiRequestError(
      errorPayload?.error || `Analysis failed with HTTP status ${response.status}.`,
      response.status,
      errorPayload?.code || "API_ERROR"
    );
  }

  const payload = parsed as Partial<AnalyzeApiResponse>;
  const validated = BriefReadyAnalysisSchema.safeParse(payload.analysis);

  if (!validated.success) {
    throw new ApiRequestError(
      "The AI analysis response did not match the expected structure. Please retry the analysis.",
      502,
      "INVALID_CLIENT_SCHEMA"
    );
  }

  return {
    originalRequest: payload.originalRequest || trimmed,
    analysis: validated.data,
    validation: payload.validation ?? {
      schemaValid: true,
      hasMarkdownFences: false,
      quoteAuditPassed: true,
      quoteAuditIssues: [],
      zodErrors: [],
    },
    model: payload.model || "gemini",
    durationMs: payload.durationMs || 0,
  };
}
