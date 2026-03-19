import prisma from "@/lib/prisma"
import { isAdmin } from "@/lib/admin"
import { getTokenFromRequest, verifyToken } from "@/lib/jwt"

export type AuthContext = {
  userId: number
  role: "admin" | "user"
  email: string
}

/**
 * Verifies JWT, loads user from DB, and returns auth context.
 * - Admin is determined from DB Role (with existing fallback logic)
 * - Non-admin can only access their own rows (by UserID)
 */
export async function requireAuth(request: Request): Promise<AuthContext> {
  const token = getTokenFromRequest(request)
  if (!token) {
    throw new Error("UNAUTHORIZED")
  }

  const payload = await verifyToken(token)
  if (!payload?.sub) {
    throw new Error("UNAUTHORIZED")
  }

  const userId = Number.parseInt(payload.sub, 10)
  if (Number.isNaN(userId)) {
    throw new Error("UNAUTHORIZED")
  }

  const user = await prisma.users.findUnique({
    where: { UserID: userId },
    select: { UserID: true, EmailAddress: true, Role: true },
  })

  if (!user) {
    throw new Error("UNAUTHORIZED")
  }

  const role: "admin" | "user" = isAdmin(user.Role ?? null, user.EmailAddress, user.UserID) ? "admin" : "user"

  return {
    userId: user.UserID,
    role,
    email: user.EmailAddress,
  }
}

