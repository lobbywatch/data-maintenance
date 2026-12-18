import * as z from "zod";
import { personSchema } from "../lwdata/schema.ts";
import type { Versioned } from "./persistence.ts";

export const feedbackFormDataFieldNameSchema = z.templateLiteral([
  z.enum(["response", "comment"]),
  "_",
  z.number(),
]);

const responseSchema = z.enum(["ok", "wrong"]);
export type FeedbackResponse = z.infer<typeof responseSchema>;

export const feedbackFormDataSchema = z
  .record(
    feedbackFormDataFieldNameSchema,
    z.union([responseSchema, z.string()]),
  )
  .and(
    z.strictObject({
      comment_global: z.string().optional(),
      version: z.string(),
    }),
  );

export function preprocessFormData(
  parsedBody: z.infer<typeof feedbackFormDataSchema>,
): Record<string, Record<string, unknown>> {
  const responses = Object.keys(parsedBody)
    .filter((key) => key.startsWith("response_"))
    .map((key) => {
      const tokens = key.split("_");
      const parsedKey = feedbackFormDataFieldNameSchema.parse(key);
      if (tokens.length === 2) {
        const interestId = tokens[1];
        if (parsedBody[parsedKey] === "ok") {
          return [interestId, { response: "ok" }];
        } else if (parsedBody[parsedKey] === "wrong") {
          const commentKey = feedbackFormDataFieldNameSchema.parse(
            `comment_${tokens[1]}`,
          );
          return [
            interestId,
            {
              response: "wrong",
              comment: parsedBody[commentKey],
            },
          ];
        }
        throw new Error("unknown response");
      }
      throw new Error("wrong key format");
    });
  return Object.fromEntries(responses);
}

export const completeFeedbackSchema = z.strictObject({
  comment: z.string().max(1000).optional(),
  interests: z.record(
    z.string(),
    z.xor([
      z.strictObject({
        response: z.literal(responseSchema.enum.ok),
      }),
      z.strictObject({
        response: z.literal(responseSchema.enum.wrong),
        comment: z.string().min(1).max(500),
      }),
    ]),
  ),
});

export type CompleteFeedback = z.infer<typeof completeFeedbackSchema>;

export const partialFeedbackSchema = z.strictObject({
  comment: z.string().max(1000).optional(),
  interests: z.record(
    z.string(),
    z.xor([
      z.strictObject({
        response: z.literal(responseSchema.enum.ok),
      }),
      z.strictObject({
        response: z.literal(responseSchema.enum.wrong),
        comment: z.string().max(500).optional(),
      }),
    ]),
  ),
});
export type PartialFeedback = z.infer<typeof partialFeedbackSchema>;

export const stringToNumber = z.codec(
  z.string().regex(z.regexes.number),
  z.number(),
  {
    decode: (str) => Number.parseInt(str),
    encode: (num) => num.toString(),
  },
);

export const createFeedbackRequestSchema = z.preprocess(
  (value) => {
    if (!(value && typeof value === "object" && "personIds" in value)) {
      return null;
    }

    if (Array.isArray(value["personIds"])) {
      const persons = value.personIds
        .filter((id) => typeof id === "string")
        .map((id) => {
          if (hasPersonTypeKeys(id, value)) {
            return {
              id,
              type: value[`type_${id}`],
            };
          }
        });

      return { persons };
    } else if (
      typeof value.personIds === "string" &&
      hasPersonTypeKeys(value.personIds, value)
    ) {
      return {
        persons: [
          { id: value.personIds, type: value[`type_${value.personIds}`] },
        ],
      };
    }
    return null;
  },
  z.strictObject({
    persons: z
      .strictObject({ id: stringToNumber, type: personSchema.shape.type })
      .array(),
  }),
);

function hasPersonTypeKeys<T extends Record<string, unknown>>(
  id: string,
  value: T,
): value is T & Record<`type_${string}`, unknown> {
  return `type_${id}` in value;
}

const stateNameSchema = z.enum([
  "new",
  "sent",
  "failed",
  "partial",
  "completed",
]);
const requestIdSchema = z.string().length(64);

const newFeedbackRequestSchema = z.strictObject({
  state: z.literal(stateNameSchema.enum.new),
  personId: z.number(),
  personType: personSchema.shape.type,
  id: requestIdSchema,
  createdAt: z.date(),
});
export type NewFeedbackRequest = z.infer<typeof newFeedbackRequestSchema>;

export function isNew(
  request: Versioned<FeedbackRequest>,
): request is Versioned<NewFeedbackRequest> {
  return request.data.state === "new";
}
const sentFeedbackRequestSchema = z.strictObject({
  state: z.literal(stateNameSchema.enum.sent),
  personId: z.number(),
  personType: personSchema.shape.type,
  id: requestIdSchema,
  createdAt: z.date(),
  updatedAt: z.date(),
  sentAt: z.date(),
});
export type SentFeedbackRequest = z.infer<typeof sentFeedbackRequestSchema>;

export function isSent(
  request: Versioned<FeedbackRequest>,
): request is Versioned<SentFeedbackRequest> {
  return request.data.state === "sent";
}

const failedFeedbackRequestSchema = z.strictObject({
  state: z.literal(stateNameSchema.enum.failed),
  personId: z.number(),
  personType: personSchema.shape.type,
  id: requestIdSchema,
  createdAt: z.date(),
  updatedAt: z.date(),
  failedAt: z.date(),
  message: z.string(),
});
export type FailedFeedbackRequest = z.infer<typeof failedFeedbackRequestSchema>;

export function isFailed(
  request: Versioned<FeedbackRequest>,
): request is Versioned<FailedFeedbackRequest> {
  return request.data.state === "failed";
}

const partialFeedbackRequestSchema = z.strictObject({
  state: z.literal(stateNameSchema.enum.partial),
  personId: z.number(),
  personType: personSchema.shape.type,
  id: requestIdSchema,
  createdAt: z.date(),
  updatedAt: z.date(),
  sentAt: z.date(),
  formData: partialFeedbackSchema,
});
export type PartialFeedbackRequest = z.infer<
  typeof partialFeedbackRequestSchema
>;

export function isPartial(
  request: Versioned<FeedbackRequest>,
): request is Versioned<PartialFeedbackRequest> {
  return request.data.state === "partial";
}
const completedFeedbackRequestSchema = z.strictObject({
  state: z.literal(stateNameSchema.enum.completed),
  personId: z.number(),
  personType: personSchema.shape.type,
  id: requestIdSchema,
  createdAt: z.date(),
  updatedAt: z.date(),
  sentAt: z.date(),
  formData: completeFeedbackSchema,
});
export type CompletedFeedbackRequest = z.infer<
  typeof completedFeedbackRequestSchema
>;
export function isCompleted(
  request: Versioned<FeedbackRequest>,
): request is Versioned<CompletedFeedbackRequest> {
  return request.data.state === "completed";
}
export const feedbackRequestSchema = z.discriminatedUnion("state", [
  newFeedbackRequestSchema,
  sentFeedbackRequestSchema,
  failedFeedbackRequestSchema,
  partialFeedbackRequestSchema,
  completedFeedbackRequestSchema,
]);
export type FeedbackRequest = z.infer<typeof feedbackRequestSchema>;

const tableSchema = z.strictObject({
  id: z.instanceof(Buffer).refine((value) => value.length === 32),
  personId: z.number(),
  personType: personSchema.shape.type,
  state: stateNameSchema,
  formData: partialFeedbackSchema.or(completeFeedbackSchema).nullable(),
  version: z.number(),
  createdAt: z.date(),
  updatedAt: z.date().nullable(),
  sentAt: z.date().nullable(),
  failedAt: z.date().nullable(),
  message: z.string().max(1000).nullable(),
});

export type FeedbackRequestTable = z.infer<typeof tableSchema>;

export const dbRowToObjCodec = z.codec(
  tableSchema,
  z.strictObject({
    version: z.string().nullable(),
    data: feedbackRequestSchema,
  }),
  {
    decode(row) {
      switch (row.state) {
        case "new":
          return {
            version: String(row.version),
            data: {
              state: "new",
              personId: row.personId,
              personType: row.personType,
              id: row.id.toString("hex"),
              createdAt: row.createdAt,
            } satisfies NewFeedbackRequest,
          };

        case "sent":
          return {
            version: String(row.version),
            data: {
              state: "sent",
              personId: row.personId,
              personType: row.personType,
              id: row.id.toString("hex"),
              createdAt: row.createdAt,
              updatedAt: row.updatedAt!,
              sentAt: row.sentAt!,
            } satisfies SentFeedbackRequest,
          };
        case "failed":
          return {
            version: String(row.version),
            data: {
              state: "failed",
              personId: row.personId,
              personType: row.personType,
              id: row.id.toString("hex"),
              createdAt: row.createdAt,
              updatedAt: row.updatedAt!,
              failedAt: row.sentAt!,
              message: row.message!,
            } satisfies FailedFeedbackRequest,
          };
        case "partial":
          return {
            version: String(row.version),
            data: {
              state: "partial",
              personId: row.personId,
              personType: row.personType,
              id: row.id.toString("hex"),
              createdAt: row.createdAt,
              updatedAt: row.updatedAt!,
              sentAt: row.sentAt!,
              formData: row.formData! as PartialFeedback,
            } satisfies PartialFeedbackRequest,
          };
        case "completed":
          return {
            version: String(row.version),
            data: {
              state: "completed",
              personId: row.personId,
              personType: row.personType,
              id: row.id.toString("hex"),
              createdAt: row.createdAt,
              updatedAt: row.updatedAt!,
              sentAt: row.sentAt!,
              formData: row.formData! as CompleteFeedback,
            } satisfies CompletedFeedbackRequest,
          };
      }
    },
    encode(obj) {
      return {
        version: parseInt(obj.version ?? "1"),
        message: null,
        sentAt: null,
        updatedAt: null,
        failedAt: null,
        formData: null,
        ...obj.data,
        id: Buffer.from(obj.data.id, "hex"),
      };
    },
  },
);
