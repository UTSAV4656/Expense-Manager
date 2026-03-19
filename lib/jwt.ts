import * as jose from "jose"

const JWT_SECRET = process.env.JWT_SECRET || "your-secret-key-change-in-production"
const ALG = "HS256"
const DEFAULT_EXP = "7d" // token expires in 7 days

export interface JwtPayload {
  sub: string // user id
  email: string
  role: string
  iat?: number
  exp?: number
}

const secret = new TextEncoder().encode(JWT_SECRET)

export async function signToken(payload: Omit<JwtPayload, "iat" | "exp">): Promise<string> {
  return await new jose.SignJWT({
    email: payload.email,
    role: payload.role,
  })
    .setProtectedHeader({ alg: ALG })
    .setSubject(payload.sub)
    .setIssuedAt()
    .setExpirationTime(DEFAULT_EXP)
    .sign(secret)
}

export async function verifyToken(token: string): Promise<JwtPayload | null> {
  try {
    const { payload } = await jose.jwtVerify(token, secret)
    return {
      sub: payload.sub as string,
      email: (payload.email as string) ?? "",
      role: (payload.role as string) ?? "user",
      iat: payload.iat,
      exp: payload.exp,
    }
  } catch {
    return null
  }
}

/**
 * Get Bearer token from request (Authorization header or cookie if you add it later)
 */
export function getTokenFromRequest(request: Request): string | null {
  const auth = request.headers.get("authorization")
  if (auth?.startsWith("Bearer ")) {
    return auth.slice(7)
  }
  return null
}
