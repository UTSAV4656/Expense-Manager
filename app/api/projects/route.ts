import { NextRequest, NextResponse } from "next/server"
import prisma from "@/lib/prisma"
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

// GET all projects (with pagination)
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const page = Math.max(1, parseInt(searchParams.get("page") || String(DEFAULT_PAGE), 10))
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get("limit") || String(DEFAULT_LIMIT), 10)))
    const userId = searchParams.get("user_id") ? parseInt(searchParams.get("user_id")!, 10) : getUserId(request)

    const where = userId ? { UserID: userId } : {}

    const [projects, total] = await Promise.all([
      prisma.projects.findMany({
        where,
        orderBy: { Created: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.projects.count({ where }),
    ])

    const totalPages = Math.ceil(total / limit)
    const transformed = projects.map((p) => ({
      project_id: p.ProjectID.toString(),
      project_name: p.ProjectName,
      project_description: p.ProjectDetail || null,
      project_start_date: p.ProjectStartDate?.toISOString().split("T")[0] ?? "",
      project_end_date: p.ProjectEndDate?.toISOString().split("T")[0] ?? null,
      budget: 0,
      is_active: p.IsActive ?? true,
      project_logo: p.ProjectLogo,
    }))

    return NextResponse.json({
      projects: transformed,
      pagination: { page, limit, total, totalPages },
    })
  } catch (error) {
    console.error("Error fetching projects:", error)
    return apiErrorResponse(error, "Failed to fetch projects")
  }
}

// POST create project
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { project_name, project_description, project_start_date, project_end_date, budget, is_active, user_id } =
      body

    const userId = user_id ?? getUserId(request)
    if (!userId) {
      return NextResponse.json({ error: "User ID is required (pass user_id or x-user-id header)" }, { status: 400 })
    }

    if (!project_name) {
      return NextResponse.json({ error: "Project name is required" }, { status: 400 })
    }

    const project = await prisma.projects.create({
      data: {
        ProjectName: project_name,
        ProjectDetail: project_description ?? null,
        ProjectStartDate: project_start_date ? new Date(project_start_date) : null,
        ProjectEndDate: project_end_date ? new Date(project_end_date) : null,
        UserID: userId,
        IsActive: is_active ?? true,
        Created: new Date(),
        Modified: new Date(),
      },
    })

    return NextResponse.json(
      {
        project: {
          project_id: project.ProjectID.toString(),
          project_name: project.ProjectName,
          project_description: project.ProjectDetail || null,
          project_start_date: project.ProjectStartDate?.toISOString().split("T")[0] ?? "",
          project_end_date: project.ProjectEndDate?.toISOString().split("T")[0] ?? null,
          budget: budget ?? 0,
          is_active: project.IsActive ?? true,
        },
      },
      { status: 201 }
    )
  } catch (error) {
    console.error("Error creating project:", error)
    return apiErrorResponse(error, "Failed to create project")
  }
}
