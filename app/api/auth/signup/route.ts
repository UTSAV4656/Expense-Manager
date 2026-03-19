import { NextRequest, NextResponse } from "next/server"
import prisma from "@/lib/prisma"
import { isAdmin } from "@/lib/admin"
import { signupSchema } from "@/lib/validations/auth"
import bcrypt from "bcryptjs"
import { apiErrorResponse } from "@/lib/api-error"

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const parsed = signupSchema.safeParse(body)

    // Validation
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid input", issues: parsed.error.issues },
        { status: 400 }
      )
    }

    const { email, password, full_name, mobile_no, currency } = parsed.data

    // Check if user already exists
    const existingUser = await prisma.users.findFirst({
      where: {
        EmailAddress: email,
      },
    })

    if (existingUser) {
      return NextResponse.json(
        { error: "Email already registered" },
        { status: 400 }
      )
    }

    // Determine currency mapping (must match Prisma enum)
    const dbCurrency = currency === "USD" ? "USD" : currency === "EUR" ? "EUR" : "INR"
    
    // Hash password with bcrypt before storing
    const hashedPassword = bcrypt.hashSync(password, 10)

    // Create new user
    const user = await prisma.users.create({
      data: {
        UserName: full_name, // Changed from fullName to full_name to match destructuring
        EmailAddress: email,
        Password: hashedPassword,
        MobileNo: mobile_no || "", // Changed from mobileNo to mobile_no to match destructuring
        Role: "User", // Default role
        Currency: dbCurrency, // Changed from currency || "INR" to dbCurrency to match original logic
        Created: new Date(),
        Modified: new Date(),
      },
      select: {
        UserID: true,
        UserName: true,
        EmailAddress: true,
        MobileNo: true,
        ProfileImage: true,
        Role: true,
        Currency: true,
        Created: true,
        Modified: true,
      },
    })

    const role = isAdmin(user.Role ?? null, user.EmailAddress, user.UserID) ? "admin" : "user"

    return NextResponse.json(
      {
        message: "User created successfully",
        user: {
          id: user.UserID,
          name: user.UserName,
          email: user.EmailAddress,
          role: user.Role,
          currency: user.Currency,
        },
      },
      { status: 201 }
    )
  } catch (error) {
    console.error("Signup error:", error)
    return apiErrorResponse(error, "Failed to create user")
  }
}
