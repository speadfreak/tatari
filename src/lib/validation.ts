import { z } from "zod";
import { ADDIS_SUB_CITIES } from "./taxonomy";

/**
 * Shared Zod schemas — used by server actions AND API routes so
 * validation rules never diverge between client and server.
 */

export const identifierSchema = z
  .string()
  .trim()
  .min(3, "Enter your username, email or phone")
  .max(120);

export const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(128);

export const registerSchema = z
  .object({
    name: z.string().trim().min(2).max(80),
    username: z
      .string()
      .trim()
      .toLowerCase()
      .regex(/^[a-z0-9_]{3,32}$/, "3-32 chars: letters, numbers, underscore")
      .optional()
      .or(z.literal("")),
    email: z.string().trim().toLowerCase().email().optional().or(z.literal("")),
    phone: z
      .string()
      .trim()
      .regex(/^\+?[0-9\s-]{9,15}$/, "Enter a valid phone number")
      .optional()
      .or(z.literal("")),
    password: passwordSchema,
    role: z.enum(["WORKER", "EMPLOYER_OWNER", "CUSTOMER", "AGENT"]),
  })
  .refine((d) => Boolean(d.email || d.phone || d.username), {
    message: "Provide at least one of: username, email or phone",
    path: ["username"],
  });

export const loginSchema = z.object({
  identifier: identifierSchema,
  password: z.string().min(1, "Password is required"),
});

export const jobSchema = z.object({
  title: z.string().trim().min(6).max(120),
  description: z.string().trim().min(30).max(5000),
  categoryId: z.string().min(1),
  jobType: z.enum(["PERMANENT", "TEMPORARY", "DAILY", "CONTRACT", "SEASONAL", "PART_TIME", "PROJECT"]),
  payMin: z.coerce.number().min(0).optional(),
  payMax: z.coerce.number().min(0).optional(),
  payPeriod: z.enum(["HOUR", "DAY", "WEEK", "MONTH", "CONTRACT"]).default("DAY"),
  workersNeeded: z.coerce.number().int().min(1).max(500).default(1),
  city: z.string().trim().default("Addis Ababa"),
  subCity: z
    .string()
    .refine((v) => (ADDIS_SUB_CITIES as readonly string[]).includes(v), "Choose an Addis Ababa sub-city")
    .optional()
    .or(z.literal("")),
  durationDays: z.coerce.number().int().min(1).max(3650).optional(),
  requirements: z.string().trim().max(2000).optional(),
  safetyNotes: z.string().trim().max(2000).optional(),
  isDailyBoard: z.boolean().default(false),
  status: z.enum(["PUBLISHED", "DRAFT"]).default("PUBLISHED"),
});

export const serviceRequestSchema = z.object({
  title: z.string().trim().min(6).max(120),
  description: z.string().trim().min(20).max(4000),
  categoryId: z.string().min(1),
  subCity: z.string().optional(),
  scheduledFor: z.string().optional(),
});

export const quotationSchema = z.object({
  requestId: z.string().min(1),
  price: z.coerce.number().min(1),
  message: z.string().trim().max(2000).optional(),
});

export const reviewSchema = z.object({
  targetId: z.string().min(1),
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().trim().max(2000).optional(),
});

export const leadSchema = z.object({
  type: z.enum(["CONTACT", "PARTNER", "DEMO", "SUPPORT", "REPORT"]),
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().toLowerCase().email(),
  phone: z.string().trim().max(30).optional(),
  organization: z.string().trim().max(120).optional(),
  message: z.string().trim().min(10).max(4000),
});

export const profileSchema = z.object({
  headline: z.string().trim().max(120).optional(),
  bio: z.string().trim().max(2000).optional(),
  subCity: z.string().optional(),
  radiusKm: z.coerce.number().int().min(1).max(120).default(10),
  experienceYears: z.coerce.number().int().min(0).max(60).default(0),
  expectedDailyPay: z.coerce.number().min(0).optional(),
  availability: z.string().optional(),
  workPassportPublic: z.boolean().default(false),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type JobInput = z.infer<typeof jobSchema>;
export type LeadInput = z.infer<typeof leadSchema>;
