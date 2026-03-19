import { NextRequest, NextResponse } from "next/server"
import prisma from "@/lib/prisma"
import { apiErrorResponse } from "@/lib/api-error"

// GET single expense
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const expenseId = parseInt(id, 10)
    if (isNaN(expenseId)) {
      return NextResponse.json({ error: "Invalid expense ID" }, { status: 400 })
    }

    const expense = await prisma.expenses.findUnique({
      where: { ExpenseID: expenseId },
      include: {
        categories: { select: { CategoryName: true } },
        sub_categories: { select: { SubCategoryName: true } },
        projects: { select: { ProjectName: true } },
      },
    })

    if (!expense) {
      return NextResponse.json({ error: "Expense not found" }, { status: 404 })
    }

    return NextResponse.json({
      expense: {
        expense_id: expense.ExpenseID.toString(),
        amount: Number(expense.Amount),
        expense_date: expense.ExpenseDate.toISOString().split("T")[0],
        description: expense.ExpenseDetail ?? expense.Description,
        attachment_path: expense.AttachmentPath,
        category_id: expense.CategoryID?.toString() ?? null,
        project_id: expense.ProjectID?.toString() ?? null,
        categories: expense.categories ? { category_name: expense.categories.CategoryName } : null,
        sub_categories: expense.sub_categories ? { sub_category_name: expense.sub_categories.SubCategoryName } : null,
        projects: expense.projects ? { project_name: expense.projects.ProjectName } : null,
      },
    })
  } catch (error) {
    console.error("Error fetching expense:", error)
    return apiErrorResponse(error, "Failed to fetch expense")
  }
}

// PUT update expense
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const expenseId = parseInt(id, 10)
    if (isNaN(expenseId)) {
      return NextResponse.json({ error: "Invalid expense ID" }, { status: 400 })
    }

    const body = await request.json()
    const { amount, expense_date, description, category_id, sub_category_id, project_id } = body

    const existing = await prisma.expenses.findUnique({ where: { ExpenseID: expenseId } })
    if (!existing) {
      return NextResponse.json({ error: "Expense not found" }, { status: 404 })
    }

    const expense = await prisma.expenses.update({
      where: { ExpenseID: expenseId },
      data: {
        ...(amount !== undefined && { Amount: amount }),
        ...(expense_date !== undefined && { ExpenseDate: new Date(expense_date) }),
        ...(description !== undefined && { ExpenseDetail: description }),
        ...(category_id !== undefined && { CategoryID: category_id ? parseInt(category_id, 10) : null }),
        ...(sub_category_id !== undefined && { SubCategoryID: sub_category_id ? parseInt(sub_category_id, 10) : null }),
        ...(project_id !== undefined && { ProjectID: project_id ? parseInt(project_id, 10) : null }),
        Modified: new Date(),
      },
      include: {
        categories: { select: { CategoryName: true } },
        sub_categories: { select: { SubCategoryName: true } },
        projects: { select: { ProjectName: true } },
      },
    })

    return NextResponse.json({
      expense: {
        expense_id: expense.ExpenseID.toString(),
        amount: Number(expense.Amount),
        expense_date: expense.ExpenseDate.toISOString().split("T")[0],
        description: expense.ExpenseDetail ?? expense.Description,
        category_id: expense.CategoryID?.toString() ?? null,
        project_id: expense.ProjectID?.toString() ?? null,
        categories: expense.categories ? { category_name: expense.categories.CategoryName } : null,
        sub_categories: expense.sub_categories ? { sub_category_name: expense.sub_categories.SubCategoryName } : null,
        projects: expense.projects ? { project_name: expense.projects.ProjectName } : null,
      },
    })
  } catch (error) {
    console.error("Error updating expense:", error)
    return apiErrorResponse(error, "Failed to update expense")
  }
}

// DELETE expense
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const expenseId = parseInt(id, 10)
    if (isNaN(expenseId)) {
      return NextResponse.json({ error: "Invalid expense ID" }, { status: 400 })
    }

    const existing = await prisma.expenses.findUnique({ where: { ExpenseID: expenseId } })
    if (!existing) {
      return NextResponse.json({ error: "Expense not found" }, { status: 404 })
    }

    await prisma.expenses.delete({ where: { ExpenseID: expenseId } })
    return NextResponse.json({ message: "Expense deleted successfully" })
  } catch (error) {
    console.error("Error deleting expense:", error)
    return apiErrorResponse(error, "Failed to delete expense")
  }
}
