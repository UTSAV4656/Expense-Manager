import { NextRequest, NextResponse } from "next/server"
import prisma from "@/lib/prisma"
import { apiErrorResponse } from "@/lib/api-error"

// GET single income
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const incomeId = parseInt(id, 10)
    if (isNaN(incomeId)) {
      return NextResponse.json({ error: "Invalid income ID" }, { status: 400 })
    }

    const income = await prisma.incomes.findUnique({
      where: { IncomeID: incomeId },
    })

    if (!income) {
      return NextResponse.json({ error: "Income not found" }, { status: 404 })
    }

    return NextResponse.json({
      income: {
        income_id: income.IncomeID.toString(),
        amount: Number(income.Amount),
        income_date: income.IncomeDate.toISOString().split("T")[0],
        description: income.IncomeDetail ?? income.Description,
      },
    })
  } catch (error) {
    console.error("Error fetching income:", error)
    return apiErrorResponse(error, "Failed to fetch income")
  }
}

// PUT update income
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const incomeId = parseInt(id, 10)
    if (isNaN(incomeId)) {
      return NextResponse.json({ error: "Invalid income ID" }, { status: 400 })
    }

    const body = await request.json()
    const { amount, income_date, description, category_id, sub_category_id, project_id } = body

    const existing = await prisma.incomes.findUnique({ where: { IncomeID: incomeId } })
    if (!existing) {
      return NextResponse.json({ error: "Income not found" }, { status: 404 })
    }

    const income = await prisma.incomes.update({
      where: { IncomeID: incomeId },
      data: {
        ...(amount !== undefined && { Amount: amount }),
        ...(income_date !== undefined && { IncomeDate: new Date(income_date) }),
        ...(description !== undefined && { IncomeDetail: description }),
        ...(category_id !== undefined && { CategoryID: category_id ? parseInt(category_id, 10) : null }),
        ...(sub_category_id !== undefined && { SubCategoryID: sub_category_id ? parseInt(sub_category_id, 10) : null }),
        ...(project_id !== undefined && { ProjectID: project_id ? parseInt(project_id, 10) : null }),
        Modified: new Date(),
      },
    })

    return NextResponse.json({
      income: {
        income_id: income.IncomeID.toString(),
        amount: Number(income.Amount),
        income_date: income.IncomeDate.toISOString().split("T")[0],
        description: income.IncomeDetail ?? income.Description,
      },
    })
  } catch (error) {
    console.error("Error updating income:", error)
    return apiErrorResponse(error, "Failed to update income")
  }
}

// DELETE income
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const incomeId = parseInt(id, 10)
    if (isNaN(incomeId)) {
      return NextResponse.json({ error: "Invalid income ID" }, { status: 400 })
    }

    const existing = await prisma.incomes.findUnique({ where: { IncomeID: incomeId } })
    if (!existing) {
      return NextResponse.json({ error: "Income not found" }, { status: 404 })
    }

    await prisma.incomes.delete({ where: { IncomeID: incomeId } })
    return NextResponse.json({ message: "Income deleted successfully" })
  } catch (error) {
    console.error("Error deleting income:", error)
    return apiErrorResponse(error, "Failed to delete income")
  }
}
