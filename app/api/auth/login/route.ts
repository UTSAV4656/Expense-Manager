import { NextRequest, NextResponse } from "next/server"
import prisma from "@/lib/prisma"
import { isAdmin } from "@/lib/admin"
import { loginSchema } from "@/lib/validations/auth"
import bcrypt from "bcryptjs"
import { apiErrorResponse } from "@/lib/api-error"

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const parsed = loginSchema.safeParse(body)
    
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid input", issues: parsed.error.issues },
        { status: 400 }
      )
    }

    const { email, password } = parsed.data

    const user = await prisma.users.findFirst({
      where: { EmailAddress: email },
    })

    if (!user) {
      return NextResponse.json(
        { error: "Invalid email or password" },
        { status: 401 }
      )
    }

    // Support legacy plain text passwords during migration
    const isPasswordValid = user.Password.startsWith("$2y$") || user.Password.startsWith("$2a$") || user.Password.startsWith("$2b$")
        ? bcrypt.compareSync(password, user.Password)
        : user.Password === password;

    if (!isPasswordValid) {
      return NextResponse.json(
        { error: "Invalid email or password" },
        { status: 401 }
      )
    }

    const userResponse = {
      id: user.UserID.toString(),
      email: user.EmailAddress,
      full_name: user.UserName,
      currency: user.Currency,
      role: isAdmin(user.Role ?? null, user.EmailAddress, user.UserID) ? ("admin" as const) : ("user" as const),
    }

    return NextResponse.json({ user: userResponse, success: true })
  } catch (error) {
    console.error("Login error:", error)
    return apiErrorResponse(error, "Login failed")
  }
}
