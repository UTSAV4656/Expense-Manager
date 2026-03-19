import { NextResponse } from "next/server"

type ApiErrorShape = {
  error: string
  details?: string
}

function isPrismaInitError(err: unknown): boolean {
  if (!err || typeof err !== "object") return false
  const name = (err as any).name
  if (name === "PrismaClientInitializationError") return true
  const msg = (err as any).message
  return typeof msg === "string" && msg.includes("Authentication failed against database server")
}

export function apiErrorResponse(err: unknown, fallbackMessage: string) {
  if (isPrismaInitError(err)) {
    const body: ApiErrorShape = {
      error: "Database unavailable",
      details:
        "Prisma could not connect/authenticate to the database. Check DATABASE_URL (username/password/host/port) and that Postgres is running.",
    }
    return NextResponse.json(body, { status: 503 })
  }

  return NextResponse.json({ error: fallbackMessage }, { status: 500 })
}

