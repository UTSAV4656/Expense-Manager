import { NextRequest, NextResponse } from "next/server"
import prisma from "@/lib/prisma"
import { apiErrorResponse } from "@/lib/api-error"

// GET single project
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const projectId = parseInt(id, 10)
    if (isNaN(projectId)) {
      return NextResponse.json({ error: "Invalid project ID" }, { status: 400 })
    }

    const project = await prisma.projects.findUnique({
      where: { ProjectID: projectId },
    })

    if (!project) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 })
    }

    return NextResponse.json({
      project: {
        project_id: project.ProjectID.toString(),
        project_name: project.ProjectName,
        project_description: project.ProjectDetail || null,
        project_start_date: project.ProjectStartDate?.toISOString().split("T")[0] ?? "",
        project_end_date: project.ProjectEndDate?.toISOString().split("T")[0] ?? null,
        budget: 0,
        is_active: project.IsActive ?? true,
      },
    })
  } catch (error) {
    console.error("Error fetching project:", error)
    return apiErrorResponse(error, "Failed to fetch project")
  }
}

// PUT update project
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const projectId = parseInt(id, 10)
    if (isNaN(projectId)) {
      return NextResponse.json({ error: "Invalid project ID" }, { status: 400 })
    }

    const body = await request.json()
    const { project_name, project_description, project_start_date, project_end_date, is_active } = body

    const existing = await prisma.projects.findUnique({ where: { ProjectID: projectId } })
    if (!existing) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 })
    }

    const project = await prisma.projects.update({
      where: { ProjectID: projectId },
      data: {
        ...(project_name !== undefined && { ProjectName: project_name }),
        ...(project_description !== undefined && { ProjectDetail: project_description }),
        ...(project_start_date !== undefined && {
          ProjectStartDate: project_start_date ? new Date(project_start_date) : null,
        }),
        ...(project_end_date !== undefined && {
          ProjectEndDate: project_end_date ? new Date(project_end_date) : null,
        }),
        ...(is_active !== undefined && { IsActive: is_active }),
        Modified: new Date(),
      },
    })

    return NextResponse.json({
      project: {
        project_id: project.ProjectID.toString(),
        project_name: project.ProjectName,
        project_description: project.ProjectDetail || null,
        project_start_date: project.ProjectStartDate?.toISOString().split("T")[0] ?? "",
        project_end_date: project.ProjectEndDate?.toISOString().split("T")[0] ?? null,
        is_active: project.IsActive ?? true,
      },
    })
  } catch (error) {
    console.error("Error updating project:", error)
    return apiErrorResponse(error, "Failed to update project")
  }
}

// DELETE project
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const projectId = parseInt(id, 10)
    if (isNaN(projectId)) {
      return NextResponse.json({ error: "Invalid project ID" }, { status: 400 })
    }

    const existing = await prisma.projects.findUnique({ where: { ProjectID: projectId } })
    if (!existing) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 })
    }

    await prisma.projects.delete({ where: { ProjectID: projectId } })
    return NextResponse.json({ message: "Project deleted successfully" })
  } catch (error) {
    console.error("Error deleting project:", error)
    return apiErrorResponse(error, "Failed to delete project")
  }
}
