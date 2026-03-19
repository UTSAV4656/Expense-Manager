"use client"

import type React from "react"
import { createContext, useContext, useState, useEffect, useCallback } from "react"

// Types
export interface User {
  id: string
  email: string
  full_name: string
  role: "admin" | "user"
  currency: string
}

export interface Category {
  category_id: string
  category_name: string
  logo_path: string | null
  sequence: number
  is_active: boolean
  sub_categories: SubCategory[]
}

export interface SubCategory {
  sub_category_id: string
  sub_category_name: string
  sequence: number
}

export interface Project {
  project_id: string
  project_name: string
  project_description: string | null
  project_start_date: string
  project_end_date: string | null
  budget: number
  is_active: boolean
}

export interface Expense {
  expense_id: string
  amount: number
  expense_date: string
  description: string | null
  attachment_path: string | null
  category_id: string | null
  project_id: string | null
  categories: { category_name: string } | null
  sub_categories: { sub_category_name: string } | null
  projects: { project_name: string } | null
}

export interface Income {
  income_id: string
  amount: number
  income_date: string
  description: string | null
}

// Removed mock initial data to ensure real data is fetched from Prisma.

// Context
interface StoreContextType {
  // Auth
  user: User | null
  isLoading: boolean
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>
  signup: (email: string, password: string, fullName: string, currency: string) => Promise<{ success: boolean; error?: string }>
  logout: () => void

  // Data
  categories: Category[]
  projects: Project[]
  expenses: Expense[]
  incomes: Income[]

  // Actions
  addExpense: (expense: Omit<Expense, "expense_id">) => Promise<void>
  deleteExpense: (id: string) => Promise<void>
  addProject: (project: Omit<Project, "project_id">) => Promise<void>
  addCategory: (name: string) => Promise<void>
  addIncome: (income: Omit<Income, "income_id">) => Promise<void>
  refreshProjects: () => Promise<void>
  refreshCategories: () => Promise<void>
  refreshExpenses: () => Promise<void>
  refreshIncomes: () => Promise<void>
}

const StoreContext = createContext<StoreContextType | null>(null)

function getHeaders(userId: string) {
  return { "Content-Type": "application/json", "x-user-id": userId }
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [categories, setCategories] = useState<Category[]>([])
  const [projects, setProjects] = useState<Project[]>([])
  const [expenses, setExpenses] = useState<Expense[]>([])
  const [incomes, setIncomes] = useState<Income[]>([])

  const fetchProjects = useCallback(async (userId: string) => {
    try {
      const res = await fetch(`/api/projects?user_id=${userId}&limit=100`)
      if (res.ok) {
        const data = await res.json()
        setProjects(
          (data.projects || []).map((p: Record<string, unknown>) => ({
            project_id: String(p.project_id),
            project_name: String(p.project_name),
            project_description: (p.project_description as string) || null,
            project_start_date: (p.project_start_date as string) || new Date().toISOString().split("T")[0],
            project_end_date: (p.project_end_date as string) || null,
            budget: Number(p.budget) || 0,
            is_active: p.is_active !== false,
          }))
        )
      }
    } catch {
      setProjects([])
    }
  }, [])

  const fetchCategories = useCallback(async (userId: string) => {
    try {
      const res = await fetch(`/api/categories?user_id=${userId}&limit=100`)
      if (res.ok) {
        const data = await res.json()
        setCategories(
          (data.categories || []).map((c: Record<string, unknown>) => ({
            category_id: String(c.category_id),
            category_name: String(c.category_name),
            logo_path: (c.logo_path as string) || null,
            sequence: Number(c.sequence) || 0,
            is_active: c.is_active !== false,
            sub_categories: ((c.sub_categories as Array<Record<string, unknown>>) || []).map((s) => ({
              sub_category_id: String(s.sub_category_id),
              sub_category_name: String(s.sub_category_name),
              sequence: Number(s.sequence) || 0,
            })),
          }))
        )
      }
    } catch {
      setCategories([])
    }
  }, [])

  const fetchExpenses = useCallback(async (userId: string) => {
    try {
      const res = await fetch(`/api/expenses?user_id=${userId}&limit=100`)
      if (res.ok) {
        const data = await res.json()
        setExpenses(
          (data.expenses || []).map((e: Record<string, unknown>) => ({
            expense_id: String(e.expense_id),
            amount: Number(e.amount),
            expense_date: String(e.expense_date),
            description: (e.description as string) || null,
            attachment_path: (e.attachment_path as string) || null,
            category_id: e.category_id ? String(e.category_id) : null,
            project_id: e.project_id ? String(e.project_id) : null,
            categories: (e.categories as { category_name: string }) || null,
            sub_categories: (e.sub_categories as { sub_category_name: string }) || null,
            projects: (e.projects as { project_name: string }) || null,
          }))
        )
      }
    } catch {
      setExpenses([])
    }
  }, [])

  const fetchIncomes = useCallback(async (userId: string) => {
    try {
      const res = await fetch(`/api/incomes?user_id=${userId}&limit=100`)
      if (res.ok) {
        const data = await res.json()
        setIncomes(
          (data.incomes || []).map((i: Record<string, unknown>) => ({
            income_id: String(i.income_id),
            amount: Number(i.amount),
            income_date: String(i.income_date),
            description: (i.description as string) || null,
          }))
        )
      }
    } catch {
      setIncomes([])
    }
  }, [])

  // Check for existing session on mount
  useEffect(() => {
    const savedUser = localStorage.getItem("expensex_user")
    if (savedUser) {
      setUser(JSON.parse(savedUser))
    }
    setIsLoading(false)
  }, [])

  // Fetch data when user logs in
  useEffect(() => {
    if (!user?.id) {
      setProjects([])
      setCategories([])
      setExpenses([])
      setIncomes([])
      return
    }
    void fetchProjects(user.id)
    void fetchCategories(user.id)
    void fetchExpenses(user.id)
    void fetchIncomes(user.id)
  }, [user?.id, fetchProjects, fetchCategories, fetchExpenses, fetchIncomes])

  const login = useCallback(async (email: string, password: string) => {
    // Try API login first (validates against users table, returns real UserID)
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      })
      if (res.ok) {
        const data = await res.json()
        const userObj: User = {
          id: data.user.id,
          email: data.user.email,
          full_name: data.user.full_name,
          role: data.user.role ?? "user",
          currency: data.user.currency ?? "INR",
        }
        setUser(userObj)
        localStorage.setItem("expensex_user", JSON.stringify(userObj))
        return { success: true }
      }
      return { success: false, error: "Invalid email or password" }
    } catch {
      return { success: false, error: "Authentication service error. Ensure the database is connected." }
    }
  }, [])

  const signup = useCallback(async (email: string, password: string, fullName: string, currency: string) => {
    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, full_name: fullName, currency }),
      })
      if (res.ok) {
        return { success: true }
      }
      const data = await res.json()
      return { success: false, error: data.error || "Failed to create account" }
    } catch {
      return { success: false, error: "Authentication service error." }
    }
  }, [])

  const logout = useCallback(() => {
    setUser(null)
    localStorage.removeItem("expensex_user")
  }, [])

  const refreshProjects = useCallback(async () => {
    if (user?.id) await fetchProjects(user.id)
  }, [user?.id, fetchProjects])

  const refreshCategories = useCallback(async () => {
    if (user?.id) await fetchCategories(user.id)
  }, [user?.id, fetchCategories])

  const refreshExpenses = useCallback(async () => {
    if (user?.id) await fetchExpenses(user.id)
  }, [user?.id, fetchExpenses])

  const refreshIncomes = useCallback(async () => {
    if (user?.id) await fetchIncomes(user.id)
  }, [user?.id, fetchIncomes])

  const addExpense = useCallback(
    async (expense: Omit<Expense, "expense_id">) => {
      if (!user?.id) {
        const newExpense: Expense = { ...expense, expense_id: Date.now().toString() }
        setExpenses((prev) => [newExpense, ...prev])
        return
      }
      const res = await fetch("/api/expenses", {
        method: "POST",
        headers: getHeaders(user.id),
        body: JSON.stringify({
          ...expense,
          user_id: parseInt(user.id, 10),
          category_id: expense.category_id || null,
          project_id: expense.project_id || null,
        }),
      })
      if (!res.ok) throw new Error("Failed to create expense")
      await fetchExpenses(user.id)
    },
    [user?.id, fetchExpenses]
  )

  const deleteExpense = useCallback(
    async (id: string) => {
      if (!user?.id) {
        setExpenses((prev) => prev.filter((e) => e.expense_id !== id))
        return
      }
      const res = await fetch(`/api/expenses/${id}`, { method: "DELETE" })
      if (!res.ok) throw new Error("Failed to delete expense")
      await fetchExpenses(user.id)
    },
    [user?.id, fetchExpenses]
  )

  const addProject = useCallback(
    async (project: Omit<Project, "project_id">) => {
      if (!user?.id) {
        const newProject: Project = { ...project, project_id: Date.now().toString() }
        setProjects((prev) => [newProject, ...prev])
        return
      }
      const res = await fetch("/api/projects", {
        method: "POST",
        headers: getHeaders(user.id),
        body: JSON.stringify({
          ...project,
          user_id: parseInt(user.id, 10),
        }),
      })
      if (!res.ok) throw new Error("Failed to create project")
      await fetchProjects(user.id)
    },
    [user?.id, fetchProjects]
  )

  const addCategory = useCallback(
    async (name: string) => {
      if (!user?.id) {
        const newCategory: Category = {
          category_id: Date.now().toString(),
          category_name: name,
          logo_path: null,
          sequence: categories.length + 1,
          is_active: true,
          sub_categories: [],
        }
        setCategories((prev) => [...prev, newCategory])
        return
      }
      const res = await fetch("/api/categories", {
        method: "POST",
        headers: getHeaders(user.id),
        body: JSON.stringify({ category_name: name, user_id: parseInt(user.id, 10) }),
      })
      if (!res.ok) throw new Error("Failed to create category")
      await fetchCategories(user.id)
    },
    [user?.id, categories.length, fetchCategories]
  )

  const addIncome = useCallback(
    async (income: Omit<Income, "income_id">) => {
      if (!user?.id) {
        const newIncome: Income = { ...income, income_id: Date.now().toString() }
        setIncomes((prev) => [newIncome, ...prev])
        return
      }
      const res = await fetch("/api/incomes", {
        method: "POST",
        headers: getHeaders(user.id),
        body: JSON.stringify({
          ...income,
          user_id: parseInt(user.id, 10),
        }),
      })
      if (!res.ok) throw new Error("Failed to create income")
      await fetchIncomes(user.id)
    },
    [user?.id, fetchIncomes]
  )

  return (
    <StoreContext.Provider
      value={{
        user,
        isLoading,
        login,
        signup,
        logout,
        categories,
        projects,
        expenses,
        incomes,
        addExpense,
        deleteExpense,
        addProject,
        addCategory,
        addIncome,
        refreshProjects,
        refreshCategories,
        refreshExpenses,
        refreshIncomes,
      }}
    >
      {children}
    </StoreContext.Provider>
  )
}

export function useStore() {
  const context = useContext(StoreContext)
  if (!context) {
    throw new Error("useStore must be used within a StoreProvider")
  }
  return context
}
