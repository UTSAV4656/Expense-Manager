import { NextRequest, NextResponse } from "next/server"
import prisma from "@/lib/prisma"
import { incomeSchema } from "@/lib/validations/models"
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

// GET all incomes (with relations, pagination)
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const page = Math.max(1, parseInt(searchParams.get("page") || String(DEFAULT_PAGE), 10))
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get("limit") || String(DEFAULT_LIMIT), 10)))
    const userId = searchParams.get("user_id") ? parseInt(searchParams.get("user_id")!, 10) : getUserId(request)

    const where = userId ? { UserID: userId } : {}

    const [incomes, total] = await Promise.all([
      prisma.incomes.findMany({
        where,
        orderBy: { IncomeDate: "desc" },
        skip: (page - 1) * limit,
        take: limit,
        include: {
          categories: { select: { CategoryName: true } },
          projects: { select: { ProjectName: true } },
        },
      }),
      prisma.incomes.count({ where }),
    ])

    const totalPages = Math.ceil(total / limit)
    const transformed = incomes.map((i) => ({
      income_id: i.IncomeID.toString(),
      amount: Number(i.Amount),
      income_date: i.IncomeDate.toISOString().split("T")[0],
      description: i.IncomeDetail ?? i.Description,
      category_id: i.CategoryID?.toString() ?? null,
      project_id: i.ProjectID?.toString() ?? null,
      people_id: i.PeopleID.toString(),
    }))

    return NextResponse.json({
      incomes: transformed,
      pagination: { page, limit, total, totalPages },
    })
  } catch (error) {
    console.error("Error fetching incomes:", error)
    return apiErrorResponse(error, "Failed to fetch incomes")
  }
}

// POST create income
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()

    // Base user ID access control checks
    const userId = body.user_id ?? getUserId(request)
    if (!userId) {
      return NextResponse.json({ error: "User ID is required (pass user_id or x-user-id header)" }, { status: 400 })
    }

    // Apply Zod validation
    const parsed = incomeSchema.safeParse({
       amount: typeof body.amount === "string" ? parseFloat(body.amount) : body.amount,
       incomeDate: body.income_date || new Date().toISOString(),
       categoryId: parseInt(body.category_id, 10),
       subCategoryId: body.sub_category_id ? parseInt(body.sub_category_id, 10) : undefined,
       peopleId: body.people_id ? parseInt(body.people_id, 10) : undefined,
       projectId: body.project_id ? parseInt(body.project_id, 10) : undefined,
       incomeDetail: body.description,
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
      incomeDate,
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

    const tempIncome = await prisma.incomes.create({
      data: {
        Amount: amount,
        IncomeDate: new Date(incomeDate),
        IncomeDetail: description,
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
        projects: { select: { ProjectName: true } },
      },
    })
    
    // Safety cast
    const income = tempIncome as any;

    return NextResponse.json(
      {
        income: {
          income_id: income.IncomeID.toString(),
          amount: Number(income.Amount),
          income_date: income.IncomeDate.toISOString().split("T")[0],
          description: income.IncomeDetail ?? income.Description,
          category_id: income.CategoryID?.toString() ?? null,
          project_id: income.ProjectID?.toString() ?? null,
          categories: income.categories ? { category_name: income.categories.CategoryName } : null,
          projects: income.projects ? { project_name: income.projects.ProjectName } : null,
        },
      },
      { status: 201 }
    )
  } catch (error) {
    console.error("Error creating income:", error)
    return apiErrorResponse(error, "Failed to create income")
  }
}
