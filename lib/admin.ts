const ADMIN_EMAILS = [
  "admin@example.com",
]

// Admin UserIDs (optional - fallback if role field is not set)
const ADMIN_USER_IDS: number[] = [
  // Add admin UserIDs here if needed
  // Example: 1, 2, 3
]

/**
 * Check if a role string indicates admin
 */
export function isAdminRole(role: string | null | undefined): boolean {
  if (!role) return false
  return role.toLowerCase() === "admin"
}

/**
 * Check if an email belongs to an admin (fallback method)
 */
export function isAdminEmail(email: string): boolean {
  return ADMIN_EMAILS.some((adminEmail) => 
    email.toLowerCase() === adminEmail.toLowerCase()
  )
}

/**
 * Check if a UserID belongs to an admin (fallback method)
 */
export function isAdminUserID(userId: number): boolean {
  return ADMIN_USER_IDS.includes(userId)
}

/**
 * Determine if a user is an admin
 * Priority: 1. Role field from DB, 2. Email check, 3. UserID check
 */
export function isAdmin(
  role?: string | null,
  email?: string,
  userId?: number
): boolean {
  // First check role field (primary method)
  if (role !== undefined && role !== null) {
    return isAdminRole(role)
  }
  
  // Fallback to email check
  if (email && isAdminEmail(email)) {
    return true
  }
  
  // Fallback to UserID check
  if (userId && isAdminUserID(userId)) {
    return true
  }
  
  return false
}
