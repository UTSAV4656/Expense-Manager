import { z } from "zod"

export const expenseSchema = z.object({
  amount: z.number().positive("Amount must be positive"),
  expenseDate: z.string().refine((date) => !isNaN(Date.parse(date)), {
    message: "Invalid date format",
  }),
  categoryId: z.number().int().positive("Invalid category"),
  subCategoryId: z.number().int().positive().optional(),
  peopleId: z.number().int().positive("Invalid person"),
  projectId: z.number().int().positive().optional(),
  expenseDetail: z.string().optional(),
  description: z.string().optional(),
  attachmentPath: z.string().optional(),
})

export const incomeSchema = z.object({
  amount: z.number().positive("Amount must be positive"),
  incomeDate: z.string().refine((date) => !isNaN(Date.parse(date)), {
    message: "Invalid date format",
  }),
  categoryId: z.number().int().positive("Invalid category"),
  subCategoryId: z.number().int().positive().optional(),
  peopleId: z.number().int().positive("Invalid person"),
  projectId: z.number().int().positive().optional(),
  incomeDetail: z.string().optional(),
  description: z.string().optional(),
  attachmentPath: z.string().optional(),
})

export const categorySchema = z.object({
  categoryName: z.string().min(2, "Category name must be at least 2 characters"),
  isExpense: z.boolean(),
  isIncome: z.boolean(),
  isActive: z.boolean().default(true),
  description: z.string().optional(),
  logoPath: z.string().optional(),
  sequence: z.number().optional()
})

export const projectSchema = z.object({
  projectName: z.string().min(2, "Project name must be at least 2 characters"),
  projectStartDate: z.string().optional(),
  projectEndDate: z.string().optional(),
  projectDetail: z.string().optional(),
  description: z.string().optional(),
  isActive: z.boolean().default(true),
  projectLogo: z.string().optional(),
})

export const peopleSchema = z.object({
  peopleName: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Invalid email address"),
  mobileNo: z.string().min(10, "Invalid mobile number"),
  peopleCode: z.string().optional(),
  password: z.string().min(6, "Password must be at least 6 characters"),
  description: z.string().optional(),
  isActive: z.boolean().default(true),
})
