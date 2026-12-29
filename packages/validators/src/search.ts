import { z } from "zod";
import { slugify } from "@repo/utils";

export const upsertSearchColorSchema = z.object({
  id: z.string().optional(),
  shadeName: z.string().trim().min(2).max(80),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(90)
    .optional()
    .transform((v) => (v ? slugify(v) : undefined)),
  colorFamily: z.string().trim().min(2).max(80),
  hexPrimary: z.string().trim().regex(/^#[0-9a-fA-F]{6}$/, "Valid 6-digit hex code required"),
  hexSecondary: z
    .string()
    .trim()
    .regex(/^#[0-9a-fA-F]{6}$/)
    .optional()
    .nullable(),
  isDualTone: z.boolean().default(false),
  isMetallic: z.boolean().default(false),
  isMulticolour: z.boolean().default(false),
  paletteTone: z
    .enum(["Jewel-Tone", "Pastel", "Metallic", "Earthy", "Neutral"])
    .default("Jewel-Tone"),
  aliases: z.array(z.string().trim().min(1).max(60)).default([]),
  displayOrder: z.number().int().min(0).default(0),
  isActive: z.boolean().default(true),
});

export const upsertSearchSynonymSchema = z.object({
  id: z.string().optional(),
  groupKey: z
    .string()
    .trim()
    .min(2)
    .max(80)
    .transform((v) => slugify(v)),
  label: z.string().trim().min(2).max(100),
  terms: z.array(z.string().trim().min(1).max(60)).min(2, "At least 2 terms required"),
  ruleType: z.enum(["EQUIVALENT", "RELATED_WEIGHTED"]).default("EQUIVALENT"),
  boostWeight: z.number().min(0.1).max(2.0).default(1.0),
  isActive: z.boolean().default(true),
  notes: z.string().trim().max(300).default(""),
});
