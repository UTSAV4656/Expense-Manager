import { NextRequest, NextResponse } from "next/server"
import prisma from "@/lib/prisma"
import { apiErrorResponse } from "@/lib/api-error"

// GET single category
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const categoryId = parseInt(id, 10)
    if (isNaN(categoryId)) {
      return NextResponse.json({ error: "Invalid category ID" }, { status: 400 })
    }

    const category = await prisma.categories.findUnique({
      where: { CategoryID: categoryId },
      include: { sub_categories: { orderBy: { Sequence: "asc" } } },
    })

    if (!category) {
      return NextResponse.json({ error: "Category not found" }, { status: 404 })
    }

    return NextResponse.json({
      category: {
        category_id: category.CategoryID.toString(),
        category_name: category.CategoryName,
        logo_path: category.LogoPath,
        sequence: category.Sequence ? Number(category.Sequence) : 0,
        is_active: category.IsActive,
        sub_categories: category.sub_categories.map((s) => ({
          sub_category_id: s.SubCategoryID.toString(),
          sub_category_name: s.SubCategoryName,
          sequence: s.Sequence ? Number(s.Sequence) : 0,
        })),
      },
    })
  } catch (error) {
    console.error("Error fetching category:", error)
    return apiErrorResponse(error, "Failed to fetch category")
  }
}

// PUT update category
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const categoryId = parseInt(id, 10)
    if (isNaN(categoryId)) {
      return NextResponse.json({ error: "Invalid category ID" }, { status: 400 })
    }

    const body = await request.json()
    const { category_name, logo_path, is_expense, is_income, is_active, sequence } = body

    const existing = await prisma.categories.findUnique({ where: { CategoryID: categoryId } })
    if (!existing) {
      return NextResponse.json({ error: "Category not found" }, { status: 404 })
    }

    const category = await prisma.categories.update({
      where: { CategoryID: categoryId },
      data: {
        ...(category_name !== undefined && { CategoryName: category_name }),
        ...(logo_path !== undefined && { LogoPath: logo_path }),
        ...(is_expense !== undefined && { IsExpense: is_expense }),
        ...(is_income !== undefined && { IsIncome: is_income }),
        ...(is_active !== undefined && { IsActive: is_active }),
        ...(sequence !== undefined && { Sequence: sequence }),
        Modified: new Date(),
      },
    })

    return NextResponse.json({
      category: {
        category_id: category.CategoryID.toString(),
        category_name: category.CategoryName,
        logo_path: category.LogoPath,
        sequence: category.Sequence ? Number(category.Sequence) : 0,
        is_active: category.IsActive,
      },
    })
  } catch (error) {
    console.error("Error updating category:", error)
    return apiErrorResponse(error, "Failed to update category")
  }
}

// DELETE category
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const categoryId = parseInt(id, 10)
    if (isNaN(categoryId)) {
      return NextResponse.json({ error: "Invalid category ID" }, { status: 400 })
    }

    const existing = await prisma.categories.findUnique({ where: { CategoryID: categoryId } })
    if (!existing) {
      return NextResponse.json({ error: "Category not found" }, { status: 404 })
    }

    await prisma.categories.delete({ where: { CategoryID: categoryId } })
    return NextResponse.json({ message: "Category deleted successfully" })
  } catch (error) {
    console.error("Error deleting category:", error)
    return apiErrorResponse(error, "Failed to delete category")
  }
}
