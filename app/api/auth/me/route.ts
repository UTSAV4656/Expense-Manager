import { NextRequest, NextResponse } from "next/server"
import prisma from "@/lib/prisma"
import { isAdmin } from "@/lib/admin"
import { getTokenFromRequest, verifyToken } from "@/lib/jwt"
import { apiErrorResponse } from "@/lib/api-error"

/**
 * GET /api/auth/me
 * Returns the current user if a valid JWT is provided in Authorization: Bearer <token>
 */
export async function GET(request: NextRequest) {
  try {
    const token = getTokenFromRequest(request)
    if (!token) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const payload = await verifyToken(token)
    if (!payload) {
      return NextResponse.json({ error: "Invalid or expired token" }, { status: 401 })
    }

    const userId = parseInt(payload.sub, 10)
    if (isNaN(userId)) {
      return NextResponse.json({ error: "Invalid token" }, { status: 401 })
    }

    const user = await prisma.users.findUnique({
      where: { UserID: userId },
      select: {
        UserID: true,
        UserName: true,
        EmailAddress: true,
        Role: true,
        MobileNo: true,
        ProfileImage: true,
        Created: true,
        Modified: true,
      },
    })

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 })
    }

    const role = isAdmin(user.Role ?? null, user.EmailAddress, user.UserID) ? "admin" : "user"
    const userData = {
      id: user.UserID.toString(),
      email: user.EmailAddress,
      full_name: user.UserName,
      mobile_no: user.MobileNo,
      profile_image: user.ProfileImage,
      role: role as "admin" | "user",
      created_at: user.Created.toISOString(),
      updated_at: user.Modified.toISOString(),
    }

    return NextResponse.json({ user: userData }, { status: 200 })
  } catch (error) {
    console.error("Error in /api/auth/me:", error)
    return apiErrorResponse(error, "Internal server error")
  }
}
