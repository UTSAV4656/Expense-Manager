import { NextRequest, NextResponse } from "next/server"
import prisma from "@/lib/prisma"
import { apiErrorResponse } from "@/lib/api-error"

const DEFAULT_PAGE = 1
const DEFAULT_LIMIT = 50

function getUserId(request: NextRequest): number | null {
  const header = request.headers.get("x-user-id")
  if (header) {
    const id = parseInt(header, 10)
    if (!isNaN(id)) return id
  }
  return null
}

// GET all categories (with sub_categories, pagination)
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const page = Math.max(1, parseInt(searchParams.get("page") || String(DEFAULT_PAGE), 10))
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get("limit") || String(DEFAULT_LIMIT), 10)))
    const userId = searchParams.get("user_id") ? parseInt(searchParams.get("user_id")!, 10) : getUserId(request)

    const where = userId ? { UserID: userId } : {}

    const [categories, total] = await Promise.all([
      prisma.categories.findMany({
        where,
        orderBy: [{ Sequence: "asc" }, { CategoryID: "asc" }],
        skip: (page - 1) * limit,
        take: limit,
        include: {
          sub_categories: {
            orderBy: { Sequence: "asc" },
          },
        },
      }),
      prisma.categories.count({ where }),
    ])

    const totalPages = Math.ceil(total / limit)
    const transformed = categories.map((c) => ({
      category_id: c.CategoryID.toString(),
      category_name: c.CategoryName,
      logo_path: c.LogoPath,
      sequence: c.Sequence ? Number(c.Sequence) : 0,
      is_active: c.IsActive,
      is_expense: c.IsExpense,
      is_income: c.IsIncome,
      sub_categories: c.sub_categories.map((s) => ({
        sub_category_id: s.SubCategoryID.toString(),
        sub_category_name: s.SubCategoryName,
        sequence: s.Sequence ? Number(s.Sequence) : 0,
      })),
    }))

    return NextResponse.json({
      categories: transformed,
      pagination: { page, limit, total, totalPages },
    })
  } catch (error) {
    console.error("Error fetching categories:", error)
    return apiErrorResponse(error, "Failed to fetch categories")
  }
}

// POST create category
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { category_name, logo_path, is_expense, is_income, sequence, user_id } = body

    const userId = user_id ?? getUserId(request)
    if (!userId) {
      return NextResponse.json({ error: "User ID is required (pass user_id or x-user-id header)" }, { status: 400 })
    }

    if (!category_name) {
      return NextResponse.json({ error: "Category name is required" }, { status: 400 })
    }

    const category = await prisma.categories.create({
      data: {
        CategoryName: category_name,
        LogoPath: logo_path ?? null,
        IsExpense: is_expense ?? true,
        IsIncome: is_income ?? false,
        IsActive: true,
        UserID: userId,
        Sequence: sequence ?? 0,
        Created: new Date(),
        Modified: new Date(),
      },
    })

    return NextResponse.json(
      {
        category: {
          category_id: category.CategoryID.toString(),
          category_name: category.CategoryName,
          logo_path: category.LogoPath,
          sequence: category.Sequence ? Number(category.Sequence) : 0,
          is_active: category.IsActive,
          sub_categories: [],
        },
      },
      { status: 201 }
    )
  } catch (error) {
    console.error("Error creating category:", error)
    return apiErrorResponse(error, "Failed to create category")
  }
}
