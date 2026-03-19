import { NextRequest, NextResponse } from "next/server"
import prisma from "@/lib/prisma"
import { apiErrorResponse } from "@/lib/api-error"

// GET single people
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const peopleId = parseInt(id, 10)
    if (isNaN(peopleId)) {
      return NextResponse.json({ error: "Invalid people ID" }, { status: 400 })
    }

    const people = await prisma.peoples.findUnique({
      where: { PeopleID: peopleId },
    })

    if (!people) {
      return NextResponse.json({ error: "People not found" }, { status: 404 })
    }

    return NextResponse.json({
      people: {
        people_id: people.PeopleID.toString(),
        people_name: people.PeopleName,
        email: people.Email,
        mobile_no: people.MobileNo,
        description: people.Description,
        is_active: people.IsActive ?? true,
      },
    })
  } catch (error) {
    console.error("Error fetching people:", error)
    return apiErrorResponse(error, "Failed to fetch people")
  }
}

// PUT update people
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const peopleId = parseInt(id, 10)
    if (isNaN(peopleId)) {
      return NextResponse.json({ error: "Invalid people ID" }, { status: 400 })
    }

    const body = await request.json()
    const { people_name, email, mobile_no, description, is_active } = body

    const existing = await prisma.peoples.findUnique({ where: { PeopleID: peopleId } })
    if (!existing) {
      return NextResponse.json({ error: "People not found" }, { status: 404 })
    }

    const people = await prisma.peoples.update({
      where: { PeopleID: peopleId },
      data: {
        ...(people_name !== undefined && { PeopleName: people_name }),
        ...(email !== undefined && { Email: email }),
        ...(mobile_no !== undefined && { MobileNo: mobile_no }),
        ...(description !== undefined && { Description: description }),
        ...(is_active !== undefined && { IsActive: is_active }),
        Modified: new Date(),
      },
    })

    return NextResponse.json({
      people: {
        people_id: people.PeopleID.toString(),
        people_name: people.PeopleName,
        email: people.Email,
        mobile_no: people.MobileNo,
        description: people.Description,
        is_active: people.IsActive ?? true,
      },
    })
  } catch (error) {
    console.error("Error updating people:", error)
    return apiErrorResponse(error, "Failed to update people")
  }
}

// DELETE people
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const peopleId = parseInt(id, 10)
    if (isNaN(peopleId)) {
      return NextResponse.json({ error: "Invalid people ID" }, { status: 400 })
    }

    const existing = await prisma.peoples.findUnique({ where: { PeopleID: peopleId } })
    if (!existing) {
      return NextResponse.json({ error: "People not found" }, { status: 404 })
    }

    await prisma.peoples.delete({ where: { PeopleID: peopleId } })
    return NextResponse.json({ message: "People deleted successfully" })
  } catch (error) {
    console.error("Error deleting people:", error)
    return apiErrorResponse(error, "Failed to delete people")
  }
}
