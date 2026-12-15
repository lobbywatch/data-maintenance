import * as z from "zod";

const compensationSchema = z.strictObject({
  type: z.enum(["paid", "paidUnknown", "volunteer", "payingMember"]),
  amount: z.number(),
  description: z.string().nullable(),
});
export type Compsensation = z.infer<typeof compensationSchema>;

export const personSchema = z.strictObject({
  type: z.enum(["lobbyist", "mp"]),
  id: z.number(),
  firstName: z.string(),
  lastName: z.string(),
  contactLanguage: z.enum(["de", "fr"]),
  lastFeedbackAt: z.date().nullish(),
  email: z.email(),
});
export type Person = z.infer<typeof personSchema>;

export const organisationSchema = z.strictObject({
  name: z.string(),
  legalForm: z.string(),
});

export type Organisation = z.infer<typeof organisationSchema>;

export const interestSchema = z.strictObject({
  id: z.number(),
  kind: z.enum([
    "mitglied",
    "vorstand",
    "beirat",
    "geschaeftsfuehrend",
    "taetig",
    "gesellschafter",
    "finanziell",
  ]),
  function: z.enum(["praesident", "vizepraesident", "mitglied"]).nullable(),
  organisation: organisationSchema,
  compensation: compensationSchema,
  mainOccupation: z.number(),
});
export type Interest = z.infer<typeof interestSchema>;
