import { Type, type Schema } from "@google/genai";
import { z } from "zod";

export const RequirementCategoryEnum = z.enum([
  "business_goal",
  "high_level_deliverable",
  "functional_requirement",
  "design_requirement",
  "technical_requirement",
  "project_constraint",
]);

export const QuestionPriorityEnum = z.enum(["high", "medium", "low"]);
export const QuestionCategoryEnum = z.enum([
  "scope",
  "technical",
  "timeline",
  "budget",
  "design",
  "content",
  "contradiction",
  "other",
]);

export const ConfirmedRequirementSchema = z.object({
  category: RequirementCategoryEnum,
  requirement: z.string().min(1),
  exactSupportingPhrase: z.string().min(1),
  explanation: z.string().min(1),
});

export const UnclearRequirementSchema = z.object({
  category: RequirementCategoryEnum,
  originalStatement: z.string().min(1),
  exactSupportingPhrase: z.string().min(1),
  whatIsUnclear: z.string().min(1),
  whatNeedsClarification: z.string().min(1),
});

export const MissingUrgencyEnum = z.enum(["blocking", "important", "optional"]);

export const MissingInformationSchema = z.object({
  urgency: MissingUrgencyEnum,
  category: RequirementCategoryEnum,
  missingDetail: z.string().min(1),
  whyItMatters: z.string().min(1),
  suggestedClarification: z.string().min(1),
});

export const VagueLanguageItemSchema = z.object({
  term: z.string().min(1),
  exactSupportingPhrase: z.string().min(1),
  clientIntention: z.string().min(1),
  missingMeasurableCriteria: z.string().min(1),
});

export const DeliverableChecklistItemSchema = z.object({
  deliverable: z.string().min(1),
  granularity: z.enum(["high_level", "detailed"]),
  status: z.literal("confirmed"),
  exactSupportingPhrase: z.string().min(1),
  unresolvedImplementationTasks: z.array(z.string().min(1)),
});

export const ClientQuestionSchema = z.object({
  priority: QuestionPriorityEnum,
  question: z.string().min(1),
  reason: z.string().min(1),
  relatedCategory: QuestionCategoryEnum,
});

export const DraftProjectBriefSchema = z.object({
  projectTitle: z.string().min(1),
  projectSummary: z.string().min(1),
  businessGoals: z.array(z.string().min(1)),
  inferredBusinessObjectives: z.array(z.string().min(1)),
  highLevelDeliverables: z.array(z.string().min(1)),
  functionalRequirements: z.array(z.string().min(1)),
  designRequirements: z.string().min(1),
  technicalRequirements: z.string().min(1),
  targetAudience: z.string().min(1),
  timelineAndMilestones: z.string().min(1),
  budgetAndConstraints: z.string().min(1),
  unresolvedImplementationTasks: z.array(z.string().min(1)),
});

export const BriefReadyAnalysisSchema = z.object({
  confirmedRequirements: z.array(ConfirmedRequirementSchema),
  unclearRequirements: z.array(UnclearRequirementSchema),
  missingInformation: z.array(MissingInformationSchema),
  vagueLanguage: z.array(VagueLanguageItemSchema),
  deliverablesChecklist: z.array(DeliverableChecklistItemSchema),
  clientQuestions: z.array(ClientQuestionSchema),
  draftProjectBrief: DraftProjectBriefSchema,
});

export type BriefReadyAnalysis = z.infer<typeof BriefReadyAnalysisSchema>;

const CATEGORY_ENUM_VALUES = [
  "business_goal",
  "high_level_deliverable",
  "functional_requirement",
  "design_requirement",
  "technical_requirement",
  "project_constraint",
];

export const BRIEF_READY_RESPONSE_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    confirmedRequirements: {
      type: Type.ARRAY,
      description:
        "Requirements confirmed at a high-level, goal, functional, design, technical, or constraint level. Do not return empty merely because implementation details are missing.",
      items: {
        type: Type.OBJECT,
        properties: {
          category: {
            type: Type.STRING,
            enum: CATEGORY_ENUM_VALUES,
            description:
              "Strict classification separating business goals, high-level deliverables, functional requirements, design requirements, technical requirements, and constraints.",
          },
          requirement: {
            type: Type.STRING,
            description: "Concise statement of the confirmed requirement at the level stated.",
          },
          exactSupportingPhrase: {
            type: Type.STRING,
            description:
              "Exact, verbatim substring copied character-for-character from the original client request.",
          },
          explanation: {
            type: Type.STRING,
            description:
              "Brief explanation of what is confirmed vs. any implementation details that remain unconfirmed.",
          },
        },
        required: ["category", "requirement", "exactSupportingPhrase", "explanation"],
      },
    },
    unclearRequirements: {
      type: Type.ARRAY,
      description:
        "Explicit client statements that are ambiguous, contradictory, or missing implementation/measurable specifics. Never place unstated inferences here (use missingInformation instead).",
      items: {
        type: Type.OBJECT,
        properties: {
          category: {
            type: Type.STRING,
            enum: CATEGORY_ENUM_VALUES,
            description: "Classification of the unclear aspect.",
          },
          originalStatement: {
            type: Type.STRING,
            description:
              "Exact verbatim sentence or clause copied character-for-character from the original client request. Never invent or paraphrase.",
          },
          exactSupportingPhrase: {
            type: Type.STRING,
            description:
              "Exact verbatim substring copied character-for-character from the original client request.",
          },
          whatIsUnclear: {
            type: Type.STRING,
            description:
              "Precise explanation of the ambiguity, contradiction, or unstated implementation/measurable criteria.",
          },
          whatNeedsClarification: {
            type: Type.STRING,
            description:
              "Specific decisions or definitions needed from the client to make this actionable.",
          },
        },
        required: [
          "category",
          "originalStatement",
          "exactSupportingPhrase",
          "whatIsUnclear",
          "whatNeedsClarification",
        ],
      },
    },
    missingInformation: {
      type: Type.ARRAY,
      description:
        "Important project decisions not specified by the client, prioritised by urgency (blocking -> important -> optional). Do not treat missing details as mandatory features.",
      items: {
        type: Type.OBJECT,
        properties: {
          urgency: {
            type: Type.STRING,
            enum: ["blocking", "important", "optional"],
            description:
              "'blocking' if scope or development cannot proceed without it; 'important' if needed for implementation planning; 'optional' if it can be decided later.",
          },
          category: {
            type: Type.STRING,
            enum: CATEGORY_ENUM_VALUES,
            description: "Classification of the missing decision.",
          },
          missingDetail: {
            type: Type.STRING,
            description: "The unspecified project decision or parameter.",
          },
          whyItMatters: {
            type: Type.STRING,
            description: "Impact on scope, architecture, cost, or delivery.",
          },
          suggestedClarification: {
            type: Type.STRING,
            description: "What the freelancer should confirm with the client.",
          },
        },
        required: [
          "urgency",
          "category",
          "missingDetail",
          "whyItMatters",
          "suggestedClarification",
        ],
      },
    },
    vagueLanguage: {
      type: Type.ARRAY,
      description:
        "Subjective, unmeasurable terms or comparative references found verbatim in the request. Preserve the client's underlying intention while identifying missing measurable criteria.",
      items: {
        type: Type.OBJECT,
        properties: {
          term: {
            type: Type.STRING,
            description: "The exact vague word or short phrase from the request.",
          },
          exactSupportingPhrase: {
            type: Type.STRING,
            description:
              "Exact verbatim sentence or unbroken clause from the original request containing the vague term.",
          },
          clientIntention: {
            type: Type.STRING,
            description:
              "What the client appears to be aiming for at a high level (without inventing technical features).",
          },
          missingMeasurableCriteria: {
            type: Type.STRING,
            description:
              "Concrete metrics, visual benchmarks, or acceptance criteria missing for objective implementation.",
          },
        },
        required: [
          "term",
          "exactSupportingPhrase",
          "clientIntention",
          "missingMeasurableCriteria",
        ],
      },
    },
    deliverablesChecklist: {
      type: Type.ARRAY,
      description:
        "Checklist of confirmed high-level and detailed deliverables explicitly requested by the client. Clearly separate confirmed deliverables from unresolved implementation tasks.",
      items: {
        type: Type.OBJECT,
        properties: {
          deliverable: {
            type: Type.STRING,
            description:
              "Confirmed deliverable explicitly requested (high-level such as 'Website' or detailed such as 'Home page').",
          },
          granularity: {
            type: Type.STRING,
            enum: ["high_level", "detailed"],
            description:
              "Whether this deliverable is high-level (e.g., website) or detailed (e.g., specific page/form).",
          },
          status: {
            type: Type.STRING,
            enum: ["confirmed"],
            description: "Must always be 'confirmed'—never add unrequested deliverables.",
          },
          exactSupportingPhrase: {
            type: Type.STRING,
            description:
              "Exact verbatim substring from the original request supporting this deliverable.",
          },
          unresolvedImplementationTasks: {
            type: Type.ARRAY,
            description:
              "Proposed or unresolved implementation tasks/decisions required before this deliverable can be scoped or built (distinct from the confirmed deliverable itself).",
            items: { type: Type.STRING },
          },
        },
        required: [
          "deliverable",
          "granularity",
          "status",
          "exactSupportingPhrase",
          "unresolvedImplementationTasks",
        ],
      },
    },
    clientQuestions: {
      type: Type.ARRAY,
      description:
        "Prioritised discovery questions for the freelancer to ask before starting work, ordered high -> medium -> low.",
      items: {
        type: Type.OBJECT,
        properties: {
          priority: {
            type: Type.STRING,
            enum: ["high", "medium", "low"],
            description: "Priority level based on project risk and scope impact.",
          },
          question: {
            type: Type.STRING,
            description: "Clear, client-friendly question to ask before starting.",
          },
          reason: {
            type: Type.STRING,
            description: "Why the answer is needed before estimating or building.",
          },
          relatedCategory: {
            type: Type.STRING,
            enum: [
              "scope",
              "technical",
              "timeline",
              "budget",
              "design",
              "content",
              "contradiction",
              "other",
            ],
            description: "Category of the unresolved topic.",
          },
        },
        required: ["priority", "question", "reason", "relatedCategory"],
      },
    },
    draftProjectBrief: {
      type: Type.OBJECT,
      description:
        "Editable structured project brief separating business goals, high-level deliverables, functional, design, and technical requirements. Unresolved items must be marked 'To be confirmed'.",
      properties: {
        projectTitle: {
          type: Type.STRING,
          description: "Factual project title based only on confirmed facts, or 'To be confirmed'.",
        },
        projectSummary: {
          type: Type.STRING,
          description:
            "Summary of confirmed facts only. Mark unresolved scope or details as 'To be confirmed'.",
        },
        businessGoals: {
          type: Type.ARRAY,
          description:
            "EXPLICITLY stated confirmed business goals only (never inferred objectives). Empty array if none were explicitly stated.",
          items: { type: Type.STRING },
        },
        inferredBusinessObjectives: {
          type: Type.ARRAY,
          description:
            "Reasonably inferred business objectives based on context (e.g. attracting customers/inquiries) when not explicitly stated. Label each clearly as inferred; never duplicate explicit businessGoals.",
          items: { type: Type.STRING },
        },
        highLevelDeliverables: {
          type: Type.ARRAY,
          description:
            "Confirmed deliverables (high-level or detailed) only. Empty array if none confirmed.",
          items: { type: Type.STRING },
        },
        functionalRequirements: {
          type: Type.ARRAY,
          description:
            "Confirmed functional requirements at the level stated (without assuming unstated implementation mechanisms). Empty array if none.",
          items: { type: Type.STRING },
        },
        designRequirements: {
          type: Type.STRING,
          description:
            "Confirmed design/branding requirements, or 'To be confirmed' (noting missing measurable criteria if applicable).",
        },
        technicalRequirements: {
          type: Type.STRING,
          description:
            "Confirmed technical requirements (excluding contradicted claims), or 'To be confirmed'.",
        },
        targetAudience: {
          type: Type.STRING,
          description:
            "Explicitly specified audience segments labeled 'Confirmed: ...', OR a cautious contextual inference labeled 'Likely audience (inferred from context, not explicitly stated): ... — To be confirmed', OR 'To be confirmed'.",
        },
        timelineAndMilestones: {
          type: Type.STRING,
          description: "Explicitly stated concrete dates/deadlines, or 'To be confirmed'.",
        },
        budgetAndConstraints: {
          type: Type.STRING,
          description: "Explicitly stated budget or hard constraints, or 'To be confirmed'.",
        },
        unresolvedImplementationTasks: {
          type: Type.ARRAY,
          description:
            "Concise list of unresolved decisions, implementation tasks, ambiguities, or contradictions marked for follow-up.",
          items: { type: Type.STRING },
        },
      },
      required: [
        "projectTitle",
        "projectSummary",
        "businessGoals",
        "inferredBusinessObjectives",
        "highLevelDeliverables",
        "functionalRequirements",
        "designRequirements",
        "technicalRequirements",
        "targetAudience",
        "timelineAndMilestones",
        "budgetAndConstraints",
        "unresolvedImplementationTasks",
      ],
    },
  },
  required: [
    "confirmedRequirements",
    "unclearRequirements",
    "missingInformation",
    "vagueLanguage",
    "deliverablesChecklist",
    "clientQuestions",
    "draftProjectBrief",
  ],
};
