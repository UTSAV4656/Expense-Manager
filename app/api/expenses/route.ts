import { NextRequest, NextResponse } from "next/server"
import prisma from "@/lib/prisma"
import { expenseSchema } from "@/lib/validations/models"
import { apiErrorResponse } from "@/lib/api-error"

const DEFAULT_PAGE = 1
const DEFAULT_LIMIT = 20

function getUserId(request: NextRequest): number | null {
  const header = request.headers.get("x-user-id")
  if (header) {
    const id = parseInt(header, 10)
    if (!isNaN(id)) return id
  }
  return null
}

// GET all expenses (with relations, pagination)
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const page = Math.max(1, parseInt(searchParams.get("page") || String(DEFAULT_PAGE), 10))
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get("limit") || String(DEFAULT_LIMIT), 10)))
    const userId = searchParams.get("user_id") ? parseInt(searchParams.get("user_id")!, 10) : getUserId(request)

    const where = userId ? { UserID: userId } : {}

    const [expenses, total] = await Promise.all([
      prisma.expenses.findMany({
        where,
        orderBy: { ExpenseDate: "desc" },
        skip: (page - 1) * limit,
        take: limit,
        include: {
          categories: { select: { CategoryName: true } },
          sub_categories: { select: { SubCategoryName: true } },
          projects: { select: { ProjectName: true } },
        },
      }),
      prisma.expenses.count({ where }),
    ])

    const totalPages = Math.ceil(total / limit)
    const transformed = expenses.map((e) => ({
      expense_id: e.ExpenseID.toString(),
      amount: Number(e.Amount),
      expense_date: e.ExpenseDate.toISOString().split("T")[0],
      description: e.ExpenseDetail ?? e.Description,
      attachment_path: e.AttachmentPath,
      category_id: e.CategoryID?.toString() ?? null,
      sub_category_id: e.SubCategoryID?.toString() ?? null,
      project_id: e.ProjectID?.toString() ?? null,
      people_id: e.PeopleID.toString(),
      categories: e.categories ? { category_name: e.categories.CategoryName } : null,
      sub_categories: e.sub_categories ? { sub_category_name: e.sub_categories.SubCategoryName } : null,
      projects: e.projects ? { project_name: e.projects.ProjectName } : null,
    }))

    return NextResponse.json({
      expenses: transformed,
      pagination: { page, limit, total, totalPages },
    })
  } catch (error) {
    console.error("Error fetching expenses:", error)
    return apiErrorResponse(error, "Failed to fetch expenses")
  }
}

// POST create expense
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()

    // Base user ID access control checks before deeper validation
    const userId = body.user_id ?? getUserId(request)
    if (!userId) {
      return NextResponse.json({ error: "User ID is required (pass user_id or x-user-id header)" }, { status: 400 })
    }

    // Apply Zod Validation
    const parsed = expenseSchema.safeParse({
       amount: typeof body.amount === "string" ? parseFloat(body.amount) : body.amount,
       expenseDate: body.expense_date || new Date().toISOString(),
       categoryId: parseInt(body.category_id, 10),
       subCategoryId: body.sub_category_id ? parseInt(body.sub_category_id, 10) : undefined,
       peopleId: body.people_id ? parseInt(body.people_id, 10) : undefined,
       projectId: body.project_id ? parseInt(body.project_id, 10) : undefined,
       expenseDetail: body.description,
       description: body.description,
    })

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid input", issues: parsed.error.issues },
        { status: 400 }
      )
    }

    const {
      amount,
      expenseDate,
      description,
      categoryId,
      subCategoryId,
      projectId,
    } = parsed.data

    let peopleId = parsed.data.peopleId
    if (!peopleId) {
      const firstPeople = await prisma.peoples.findFirst({
        where: { UserID: userId },
      })
      if (!firstPeople) {
        const defaultPeople = await prisma.peoples.create({
          data: {
            PeopleName: "Default",
            Email: "default@local",
            MobileNo: "",
            Password: "default",
            UserID: userId,
            Created: new Date(),
            Modified: new Date(),
          },
        })
        peopleId = defaultPeople.PeopleID
      } else {
        peopleId = firstPeople.PeopleID
      }
    }

    const tempExpense: any = await prisma.expenses.create({
      data: {
        Amount: amount,
        ExpenseDate: new Date(expenseDate),
        ExpenseDetail: description,
        CategoryID: categoryId,
        SubCategoryID: subCategoryId,
        ProjectID: projectId,
        PeopleID: peopleId,
        UserID: userId,
        Created: new Date(),
        Modified: new Date(),
      },
      include: {
        categories: { select: { CategoryName: true } },
        sub_categories: { select: { SubCategoryName: true } },
        projects: { select: { ProjectName: true } },
      },
    })
    
    // Safety fallback for TS while schema types catch up
    const expense = tempExpense as any;

    return NextResponse.json(
      {
        expense: {
          expense_id: expense.ExpenseID.toString(),
          amount: Number(expense.Amount),
          expense_date: expense.ExpenseDate.toISOString().split("T")[0],
          description: expense.ExpenseDetail ?? expense.Description,
          attachment_path: expense.AttachmentPath,
          category_id: expense.CategoryID?.toString() ?? null,
          sub_category_id: expense.SubCategoryID?.toString() ?? null,
          project_id: expense.ProjectID?.toString() ?? null,
          categories: expense.categories ? { category_name: expense.categories.CategoryName } : null,
          sub_categories: expense.sub_categories ? { sub_category_name: expense.sub_categories.SubCategoryName } : null,
          projects: expense.projects ? { project_name: expense.projects.ProjectName } : null,
        },
      },
      { status: 201 }
    )
  } catch (error) {
    console.error("Error creating expense:", error)
    return apiErrorResponse(error, "Failed to create expense")
  }
}
