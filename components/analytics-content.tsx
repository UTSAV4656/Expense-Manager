"use client"

import { useState } from "react"
import { motion } from "framer-motion"
import { Header } from "@/components/header"
import { CyberCard } from "@/components/cyber-card"
import { Button } from "@/components/ui/button"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
} from "recharts"
import { FileSpreadsheet, FileText, TrendingUp, TrendingDown, Calendar, Zap } from "lucide-react"
import { formatCurrency } from "@/lib/utils"
import type { User } from "@/lib/store"

interface AnalyticsContentProps {
  user: User
  expenses: Array<{
    amount: number
    expense_date: string
    categories: { category_name: string } | null
  }>
  incomes: Array<{
    amount: number
    income_date: string
  }>
}

const MONTH_LABELS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"] as const

const containerVariants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.1, delayChildren: 0.1 },
  },
}

const itemVariants = {
  hidden: { opacity: 0, y: 30, scale: 0.95 },
  show: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { type: "spring", stiffness: 300, damping: 24 },
  },
}

export function AnalyticsContent({ user, expenses, incomes }: AnalyticsContentProps) {
  const [timeRange, setTimeRange] = useState<"month" | "year">("month")

  const totalExpenses = expenses.reduce((sum, e) => sum + Number(e.amount), 0)
  const totalIncome = incomes.reduce((sum, i) => sum + Number(i.amount), 0)

  const now = new Date()
  const currentYear = now.getFullYear()

  const monthlyBuckets = MONTH_LABELS.map((label, idx) => ({
    month: label,
    index: idx,
    income: 0,
    expenses: 0,
  }))

  const isInRange = (d: Date) => {
    if (timeRange === "year") return d.getFullYear() === currentYear
    const start = new Date(currentYear, now.getMonth() - 5, 1)
    return d >= start && d <= now
  }

  incomes.forEach((i) => {
    const d = new Date(i.income_date)
    if (!isNaN(d.getTime()) && isInRange(d)) {
      const m = d.getMonth()
      monthlyBuckets[m].income += Number(i.amount)
    }
  })

  expenses.forEach((e) => {
    const d = new Date(e.expense_date)
    if (!isNaN(d.getTime()) && isInRange(d)) {
      const m = d.getMonth()
      monthlyBuckets[m].expenses += Number(e.amount)
    }
  })

  const monthlySeries = monthlyBuckets.filter((b) =>
    timeRange === "year" ? b.income || b.expenses : b.index >= now.getMonth() - 5 && b.index <= now.getMonth(),
  )

  const categoryMap = new Map<string, number>()
  expenses.forEach((e) => {
    const name = e.categories?.category_name || "Uncategorized"
    categoryMap.set(name, (categoryMap.get(name) ?? 0) + Number(e.amount))
  })

  const maxCategory = Array.from(categoryMap.values()).reduce((m, v) => (v > m ? v : m), 0) || 1
  const categoryBreakdown = Array.from(categoryMap.entries()).map(([category, amount]) => ({
    category,
    amount,
    fullMark: maxCategory,
  }))

  const downloadCSV = (content: string, filename: string) => {
    const blob = new Blob([content], { type: "text/csv;charset=utf-8;" })
    const link = document.createElement("a")
    link.href = URL.createObjectURL(blob)
    link.download = filename
    link.style.visibility = "hidden"
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  const handleExportExpenses = () => {
    if (expenses.length === 0) return
    const headers = ["Date", "Category", "Amount"]
    const csvContent = [
      headers.join(","),
      ...expenses.map((e) => {
        const date = new Date(e.expense_date).toLocaleDateString()
        const category = `"${e.categories?.category_name || "Uncategorized"}"`
        const amount = e.amount.toString()
        return [date, category, amount].join(",")
      }),
    ].join("\n")
    downloadCSV(csvContent, `expenses_analytics_${new Date().toISOString().split("T")[0]}.csv`)
  }

  const handleExportIncomes = () => {
    if (incomes.length === 0) return
    const headers = ["Date", "Amount"]
    const csvContent = [
      headers.join(","),
      ...incomes.map((i) => {
        const date = new Date(i.income_date).toLocaleDateString()
        const amount = i.amount.toString()
        return [date, amount].join(",")
      }),
    ].join("\n")
    downloadCSV(csvContent, `incomes_analytics_${new Date().toISOString().split("T")[0]}.csv`)
  }

  return (
    <>
      <Header title="Analytics Center" subtitle="Deep insights into your financial data" />

      <motion.div variants={containerVariants} initial="hidden" animate="show" className="p-8 space-y-6">
        {/* Time Range Toggle + Export */}
        <motion.div variants={itemVariants} className="flex items-center justify-between">
          <Tabs value={timeRange} onValueChange={(v) => setTimeRange(v as "month" | "year")}>
            <TabsList className="glass">
              <TabsTrigger value="month" className="data-[state=active]:bg-primary/20 data-[state=active]:text-primary">
                <Calendar className="w-4 h-4 mr-2" />
                Monthly
              </TabsTrigger>
              <TabsTrigger value="year" className="data-[state=active]:bg-primary/20 data-[state=active]:text-primary">
                <Calendar className="w-4 h-4 mr-2" />
                Yearly
              </TabsTrigger>
            </TabsList>
          </Tabs>

          <div className="flex items-center gap-3">
            <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
              <Button variant="outline" className="border-border/50 bg-transparent hover:bg-muted/50" onClick={handleExportExpenses}>
                <FileSpreadsheet className="w-4 h-4 mr-2" />
                Export Expenses CSV
              </Button>
            </motion.div>
            <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
              <Button variant="outline" className="border-border/50 bg-transparent hover:bg-muted/50" onClick={handleExportIncomes}>
                <FileText className="w-4 h-4 mr-2" />
                Export Incomes CSV
              </Button>
            </motion.div>
          </div>
        </motion.div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <motion.div variants={itemVariants}>
            <CyberCard glowColor="pink" delay={0}>
              <div className="flex items-center justify-between">
                <div className="space-y-2">
                  <p className="text-sm text-muted-foreground font-medium">Total Expenses</p>
                  <motion.p
                    className="text-3xl font-bold font-mono"
                    initial={{ opacity: 0, scale: 0.5 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.3 }}
                  >
                    {formatCurrency(totalExpenses, user.currency)}
                  </motion.p>
                </div>
                <motion.div
                  className="p-3 rounded-xl bg-[oklch(0.70_0.25_320/0.2)]"
                  whileHover={{ rotate: 10, scale: 1.1 }}
                >
                  <TrendingDown className="w-6 h-6 text-[oklch(0.70_0.25_320)]" />
                </motion.div>
              </div>
              <div className="flex items-center gap-1.5 mt-4 text-sm">
                <TrendingDown className="w-4 h-4 text-[oklch(0.70_0.25_25)]" />
                <span className="text-[oklch(0.70_0.25_25)]">-5.2%</span>
                <span className="text-muted-foreground">vs last period</span>
              </div>
            </CyberCard>
          </motion.div>

          <motion.div variants={itemVariants}>
            <CyberCard glowColor="cyan" delay={1}>
              <div className="flex items-center justify-between">
                <div className="space-y-2">
                  <p className="text-sm text-muted-foreground font-medium">Total Income</p>
                  <motion.p
                    className="text-3xl font-bold font-mono"
                    initial={{ opacity: 0, scale: 0.5 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.4 }}
                  >
                    {formatCurrency(totalIncome, user.currency)}
                  </motion.p>
                </div>
                <motion.div
                  className="p-3 rounded-xl bg-[oklch(0.80_0.20_190/0.2)]"
                  whileHover={{ rotate: 10, scale: 1.1 }}
                >
                  <TrendingUp className="w-6 h-6 text-[oklch(0.80_0.20_190)]" />
                </motion.div>
              </div>
              <div className="flex items-center gap-1.5 mt-4 text-sm">
                <TrendingUp className="w-4 h-4 text-[oklch(0.80_0.22_145)]" />
                <span className="text-[oklch(0.80_0.22_145)]">+12.3%</span>
                <span className="text-muted-foreground">vs last period</span>
              </div>
            </CyberCard>
          </motion.div>

          <motion.div variants={itemVariants}>
            <CyberCard glowColor="green" delay={2}>
              <div className="flex items-center justify-between">
                <div className="space-y-2">
                  <p className="text-sm text-muted-foreground font-medium">Net Savings</p>
                  <motion.p
                    className="text-3xl font-bold font-mono"
                    initial={{ opacity: 0, scale: 0.5 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.5 }}
                  >
                    {formatCurrency(totalIncome - totalExpenses, user.currency)}
                  </motion.p>
                </div>
                <motion.div
                  className="p-3 rounded-xl bg-[oklch(0.80_0.22_145/0.2)]"
                  whileHover={{ rotate: 10, scale: 1.1 }}
                >
                  <Zap className="w-6 h-6 text-[oklch(0.80_0.22_145)]" />
                </motion.div>
              </div>
              <div className="flex items-center gap-1.5 mt-4 text-sm">
                <TrendingUp className="w-4 h-4 text-[oklch(0.80_0.22_145)]" />
                <span className="text-[oklch(0.80_0.22_145)]">+28.1%</span>
                <span className="text-muted-foreground">savings rate</span>
              </div>
            </CyberCard>
          </motion.div>
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          {/* Bar Chart */}
          <motion.div variants={itemVariants}>
            <CyberCard hover={false} delay={3}>
              <h3 className="text-lg font-bold mb-6">Income vs Expenses by Month</h3>
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={monthlySeries}>
                    <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.25 0.04 260)" />
                    <XAxis dataKey="month" stroke="oklch(0.60 0.02 260)" fontSize={12} />
                    <YAxis stroke="oklch(0.60 0.02 260)" fontSize={12} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "oklch(0.14 0.025 260)",
                        border: "1px solid oklch(0.25 0.04 260)",
                        borderRadius: "12px",
                        boxShadow: "0 8px 32px oklch(0 0 0 / 0.3)",
                      }}
                    />
                    <Bar dataKey="expenses" fill="oklch(0.70 0.25 290 / 0.7)" name="Expenses" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="income" fill="oklch(0.80 0.20 190)" name="Income" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CyberCard>
          </motion.div>

          {/* Radar Chart */}
          <motion.div variants={itemVariants}>
            <CyberCard glowColor="violet" hover={false} delay={4}>
              <h3 className="text-lg font-bold mb-6">Expense Category Distribution</h3>
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart data={categoryBreakdown}>
                    <PolarGrid stroke="oklch(0.25 0.04 260)" />
                    <PolarAngleAxis dataKey="category" stroke="oklch(0.60 0.02 260)" fontSize={12} />
                    <PolarRadiusAxis stroke="oklch(0.60 0.02 260)" fontSize={10} />
                    <Radar
                      name="Amount"
                      dataKey="amount"
                      stroke="oklch(0.80 0.20 190)"
                      fill="oklch(0.80 0.20 190)"
                      fillOpacity={0.4}
                      strokeWidth={2}
                    />
                  </RadarChart>
                </ResponsiveContainer>
              </div>
            </CyberCard>
          </motion.div>
        </div>

        {/* Trend Line */}
        <motion.div variants={itemVariants}>
            <CyberCard hover={false} glowColor="orange" delay={5}>
            <h3 className="text-lg font-bold mb-6">Expense Trend Analysis</h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={monthlySeries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.25 0.04 260)" />
                  <XAxis dataKey="month" stroke="oklch(0.60 0.02 260)" fontSize={12} />
                  <YAxis stroke="oklch(0.60 0.02 260)" fontSize={12} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "oklch(0.14 0.025 260)",
                      border: "1px solid oklch(0.25 0.04 260)",
                      borderRadius: "12px",
                      boxShadow: "0 8px 32px oklch(0 0 0 / 0.3)",
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="thisYear"
                    stroke="oklch(0.80 0.20 190)"
                    strokeWidth={3}
                    dot={{ fill: "oklch(0.80 0.20 190)", strokeWidth: 2, r: 4 }}
                    activeDot={{ r: 8, fill: "oklch(0.80 0.20 190)" }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CyberCard>
        </motion.div>
      </motion.div>
    </>
  )
}
