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

// GET all peoples (for user, pagination)
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const page = Math.max(1, parseInt(searchParams.get("page") || String(DEFAULT_PAGE), 10))
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get("limit") || String(DEFAULT_LIMIT), 10)))
    const userId = searchParams.get("user_id") ? parseInt(searchParams.get("user_id")!, 10) : getUserId(request)

    if (!userId) {
      return NextResponse.json({ error: "User ID is required (pass user_id or x-user-id header)" }, { status: 400 })
    }

    const [peoples, total] = await Promise.all([
      prisma.peoples.findMany({
        where: { UserID: userId },
        orderBy: { Created: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.peoples.count({ where: { UserID: userId } }),
    ])

    const totalPages = Math.ceil(total / limit)
    const transformed = peoples.map((p) => ({
      people_id: p.PeopleID.toString(),
      people_name: p.PeopleName,
      email: p.Email,
      mobile_no: p.MobileNo,
      description: p.Description,
      is_active: p.IsActive ?? true,
    }))

    return NextResponse.json({
      peoples: transformed,
      pagination: { page, limit, total, totalPages },
    })
  } catch (error) {
    console.error("Error fetching peoples:", error)
    return apiErrorResponse(error, "Failed to fetch peoples")
  }
}

// POST create people
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { people_name, email, mobile_no, description, password, user_id } = body

    const userId = user_id ?? getUserId(request)
    if (!userId) {
      return NextResponse.json({ error: "User ID is required (pass user_id or x-user-id header)" }, { status: 400 })
    }

    if (!people_name || !email) {
      return NextResponse.json({ error: "People name and email are required" }, { status: 400 })
    }

    const people = await prisma.peoples.create({
      data: {
        PeopleName: people_name,
        Email: email,
        MobileNo: mobile_no ?? "",
        Description: description ?? null,
        Password: password ?? "default",
        UserID: userId,
        IsActive: true,
        Created: new Date(),
        Modified: new Date(),
      },
    })

    return NextResponse.json(
      {
        people: {
          people_id: people.PeopleID.toString(),
          people_name: people.PeopleName,
          email: people.Email,
          mobile_no: people.MobileNo,
          description: people.Description,
          is_active: people.IsActive ?? true,
        },
      },
      { status: 201 }
    )
  } catch (error) {
    console.error("Error creating people:", error)
    return apiErrorResponse(error, "Failed to create people")
  }
}
