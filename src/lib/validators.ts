import { z } from "zod"

export const uuidSchema = z.string().uuid()

export const roleSchema = z.enum(["DIRECTOR", "PM", "DESIGNER", "ENGINEER"])

export const httpUrlSchema = z
  .string()
  .trim()
  .max(2048)
  .refine(
    (val) => {
      try {
        const u = new URL(val)
        return u.protocol === "https:" || u.protocol === "http:"
      } catch {
        return false
      }
    },
    { message: "URL must use http:// or https://" }
  )

export const createTeamMemberSchema = z.object({
  name: z.string().trim().min(1).max(120),
  email: z.string().trim().toLowerCase().email().max(254),
  role: roleSchema.optional().default("DESIGNER"),
  password: z.string().trim().min(12).max(128).optional().or(z.literal("")),
  avatarUrl: httpUrlSchema.optional().or(z.literal("")).nullable(),
})

export const createClientSchema = z.object({
  name: z.string().trim().min(1).max(200),
  contactPerson: z.string().trim().max(150).optional().nullable(),
  designation: z.string().trim().max(150).optional().nullable(),
  phone: z.string().trim().max(40).optional().nullable(),
  email: z.string().trim().email().max(254).optional().or(z.literal("")).nullable(),
  location: z.string().trim().max(200).optional().nullable(),
  industry: z.string().trim().max(120).optional().nullable(),
  gstNumber: z.string().trim().max(30).optional().nullable(),
  notes: z.string().trim().max(4000).optional().nullable(),
  relationshipStage: z
    .enum(["PROSPECT", "ONBOARDED", "ACTIVE", "RETAINED", "CHURNED"])
    .optional(),
})

export const createShareTokenSchema = z.object({
  projectId: uuidSchema,
  showFinancials: z.boolean().optional().default(false),
  regenerate: z.boolean().optional().default(false),
})

export const createContractSchema = z.object({
  projectId: uuidSchema,
  clientId: uuidSchema.optional().nullable(),
  contractType: z.string().trim().max(30).optional(),
  title: z.string().trim().min(1).max(250),
  totalValue: z.coerce.number().finite().min(0).max(1_000_000_000),
  currency: z.string().trim().min(3).max(5).optional(),
  scopeMarkdown: z.string().max(50_000).optional().nullable(),
  terms: z.string().max(50_000).optional().nullable(),
})

export const createInvoiceSchema = z.object({
  projectId: uuidSchema,
  milestoneName: z.string().trim().min(1).max(200),
  amount: z.coerce.number().finite().positive().max(1_000_000_000),
  isInterState: z.boolean().optional().default(false),
  dueDate: z.string().trim().max(40).optional().nullable(),
  currency: z.string().trim().min(3).max(5).optional(),
  customFxRate: z.coerce.number().finite().positive().max(10_000).optional().nullable(),
  milestonePct: z.coerce.number().finite().min(0).max(100).optional().nullable(),
  paymentTerms: z.string().trim().max(200).optional().nullable(),
  notes: z.string().trim().max(2000).optional().nullable(),
})

export function validationErrorMessage(err: z.ZodError): string {
  const first = err.issues[0]
  if (!first) return "Invalid request payload"
  const field = first.path.join(".")
  return field ? `${field}: ${first.message}` : first.message
}
