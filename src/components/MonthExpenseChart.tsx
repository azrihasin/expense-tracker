"use client"

import * as React from "react"
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts"
import { Calendar, MoreVertical } from "lucide-react"
import { useExpenseStore } from "@/store/expenseStore"
import type { Expense } from "@/lib/db"

import {
  Card,
  CardContent,
} from "@/components/ui/card"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart"
import type { ChartConfig } from "@/components/ui/chart"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu"
import { Button } from "@pureui/button"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination"
import { AddExpenseDialog } from "@/components/AddExpenseDialog"
import { AddManyExpensesDialog } from "@/components/AddManyExpensesDialog"

// Generate chart data by day (current month)
const generateDayData = () => {
  const currentDate = new Date()
  const year = currentDate.getFullYear()
  const month = currentDate.getMonth()
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  
  const data = []
  for (let day = 1; day <= daysInMonth; day++) {
    const date = new Date(year, month, day)
    const dateString = date.toISOString().split('T')[0]
    
    // Generate random expenses for demonstration
    // Replace this with your actual expense data
    const expenses = Math.floor(Math.random() * 300) + 50
    
    data.push({
      date: dateString,
      expenses: expenses,
    })
  }
  
  return data
}

// Generate chart data by month (current year)
const generateMonthData = () => {
  const currentDate = new Date()
  const year = currentDate.getFullYear()
  
  const data = []
  
  for (let month = 0; month < 12; month++) {
    const dateString = `${year}-${String(month + 1).padStart(2, '0')}`
    
    // Generate random monthly expenses for demonstration
    // Replace this with your actual expense data aggregated by month
    const expenses = Math.floor(Math.random() * 3000) + 1000
    
    data.push({
      date: dateString,
      expenses: expenses,
    })
  }
  
  return data
}

// Generate chart data by year (last 5 years)
const generateYearData = () => {
  const currentDate = new Date()
  const currentYear = currentDate.getFullYear()
  
  const data = []
  // Show last 5 years
  for (let i = 4; i >= 0; i--) {
    const year = currentYear - i
    const dateString = String(year)
    
    // Generate random yearly expenses for demonstration
    // Replace this with your actual expense data aggregated by year
    const expenses = Math.floor(Math.random() * 30000) + 15000
    
    data.push({
      date: dateString,
      expenses: expenses,
    })
  }
  
  return data
}

const chartConfig = {
  expenses: {
    label: "Expenses",
    color: "hsl(var(--chart-1))",
  },
} satisfies ChartConfig

export function MonthExpenseChart() {
  // Get expenses from Zustand store
  const { expenses, loadExpenses } = useExpenseStore()
  const [timeRange, setTimeRange] = React.useState("day")
  const [currentPage, setCurrentPage] = React.useState(1)
  const [selectedDate, setSelectedDate] = React.useState<string | null>(null)
  const [editingExpense, setEditingExpense] = React.useState<Expense | null>(null)
  const [dialogOpen, setDialogOpen] = React.useState(false)
  const [dateFilter, setDateFilter] = React.useState<string>("current")
  const itemsPerPage = 5

  // Load expenses on mount
  React.useEffect(() => {
    loadExpenses()
  }, [loadExpenses])

  // Get all months that have records, sorted by date (newest first)
  const getAllMonthsWithRecords = React.useMemo(() => {
    // Get all unique month-year combinations from expenses
    const monthSet = new Set<string>()
    expenses.forEach((expense) => {
      const yearMonth = expense.date.substring(0, 7) // Get YYYY-MM
      monthSet.add(yearMonth)
    })

    // Convert to array and sort by date (newest first)
    const months: Array<{ label: string; value: string; year: number; month: number }> = []
    monthSet.forEach((yearMonth) => {
      const [year, month] = yearMonth.split("-")
      const date = new Date(parseInt(year), parseInt(month) - 1, 1)
      months.push({
        label: date.toLocaleDateString("en-US", { month: "short", year: "numeric" }),
        value: yearMonth,
        year: parseInt(year),
        month: parseInt(month),
      })
    })

    // Sort by year (descending) then by month (descending)
    months.sort((a, b) => {
      if (a.year !== b.year) {
        return b.year - a.year
      }
      return b.month - a.month
    })

    return months
  }, [expenses])

  // Check if current month has records and get its value
  const now = new Date()
  const currentMonthValue = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`
  const currentMonthHasRecords = getAllMonthsWithRecords.some((month) => month.value === currentMonthValue)

  // Filter out current month from the list (since it's shown as "This Month" badge if it has records)
  const monthsExcludingCurrent = getAllMonthsWithRecords.filter((month) => month.value !== currentMonthValue)

  // Calculate how many badges we'll show
  // "All" is always shown (1)
  // "This Month" is shown only if it has records (0 or 1)
  // So we can show up to 5-6 more month badges to reach 7 total
  const badgesToShow = 1 + (currentMonthHasRecords ? 1 : 0) // "All" + "This Month" (if applicable)
  const maxMonthBadges = 7 - badgesToShow // Remaining slots for month badges
  
  const monthBadges = monthsExcludingCurrent.slice(0, maxMonthBadges)
  const otherMonths = monthsExcludingCurrent.slice(maxMonthBadges)

  // Group other months by year for the dropdown menu
  const getOtherMonthsGrouped = React.useMemo(() => {
    if (otherMonths.length === 0) return {}

    const groupedByYear: Record<number, Array<{ label: string; value: string; year: number; month: number }>> = {}
    otherMonths.forEach((month) => {
      if (!groupedByYear[month.year]) {
        groupedByYear[month.year] = []
      }
      groupedByYear[month.year].push(month)
    })

    return groupedByYear
  }, [otherMonths])

  // Filter expenses based on date filter
  const dateFilteredExpenses = React.useMemo(() => {
    if (dateFilter === "all") return expenses
    
    if (dateFilter === "current") {
      const now = new Date()
      const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`
      return expenses.filter((expense) => expense.date.startsWith(currentMonth))
    }
    
    return expenses.filter((expense) => expense.date.startsWith(dateFilter))
  }, [dateFilter, expenses])

  const filteredData = React.useMemo(() => {
    // Generate data based on timeRange and dateFilter
    if (timeRange === "day") {
      // Filter to selected month if dateFilter is set
      if (dateFilter === "all") {
        // For "all", show current month by default
        return generateDayData()
      } else {
        const targetMonth = dateFilter === "current" 
          ? new Date()
          : new Date(dateFilter + "-01")
        const year = targetMonth.getFullYear()
        const month = targetMonth.getMonth()
        const daysInMonth = new Date(year, month + 1, 0).getDate()
        
        const data = []
        for (let day = 1; day <= daysInMonth; day++) {
          const date = new Date(year, month, day)
          const dateString = date.toISOString().split('T')[0]
          
          // Calculate actual expenses for this day
          const dayExpenses = Math.max(0, dateFilteredExpenses
            .filter(expense => expense.date === dateString)
            .reduce((sum, expense) => sum + expense.amount, 0))
          
          data.push({
            date: dateString,
            expenses: dayExpenses,
          })
        }
        return data
      }
    } else if (timeRange === "month") {
      if (dateFilter === "all") {
        return generateMonthData()
      } else {
        // Show only the selected year
        const targetYear = dateFilter === "current"
          ? new Date().getFullYear()
          : parseInt(dateFilter.split("-")[0])
        
        const data = []
        for (let month = 0; month < 12; month++) {
          const dateString = `${targetYear}-${String(month + 1).padStart(2, '0')}`
          
          // Calculate actual expenses for this month
          const monthExpenses = Math.max(0, dateFilteredExpenses
            .filter(expense => expense.date.startsWith(dateString))
            .reduce((sum, expense) => sum + expense.amount, 0))
          
          data.push({
            date: dateString,
            expenses: monthExpenses,
          })
        }
        return data
      }
    } else if (timeRange === "year") {
      return generateYearData()
    }
    return generateDayData() // Default to day view
  }, [timeRange, dateFilter, dateFilteredExpenses])

  // Calculate total expenses based on selected filter
  const totalExpenses = React.useMemo(() => {
    if (dateFilter === "all") {
      return expenses.reduce((acc, expense) => acc + expense.amount, 0)
    }
    return dateFilteredExpenses.reduce((acc, expense) => acc + expense.amount, 0)
  }, [dateFilter, expenses, dateFilteredExpenses])

  // Get display label for total expenses
  const totalExpensesLabel = React.useMemo(() => {
    if (dateFilter === "all") {
      return "Total Expenses"
    } else if (dateFilter === "current") {
      return "Total Expenses this month"
    } else {
      const [year, month] = dateFilter.split("-")
      const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
      return `Total Expenses - ${monthNames[parseInt(month) - 1]} ${year}`
    }
  }, [dateFilter])

  // Filter expenses based on clicked date
  const filteredExpenses = React.useMemo(() => {
    let filteredList = dateFilteredExpenses

    // Filter by selected date/month/year if a chart point was clicked
    if (selectedDate) {
      if (timeRange === "day") {
        // Filter by exact date match
        filteredList = filteredList.filter(expense => expense.date === selectedDate)
      } else if (timeRange === "month") {
        // Filter by year-month match (format: YYYY-MM)
        filteredList = filteredList.filter(expense => {
          const expenseYearMonth = expense.date.substring(0, 7) // Get YYYY-MM
          return expenseYearMonth === selectedDate
        })
      } else if (timeRange === "year") {
        // Filter by year match
        filteredList = filteredList.filter(expense => {
          const expenseYear = expense.date.substring(0, 4) // Get YYYY
          return expenseYear === selectedDate
        })
      }
    }

    // Sort by creation timestamp (latest first), fallback to date for older entries
    return filteredList.sort((a, b) => {
      const timeA = a.createdAt ? new Date(a.createdAt).getTime() : new Date(a.date).getTime()
      const timeB = b.createdAt ? new Date(b.createdAt).getTime() : new Date(b.date).getTime()
      return timeB - timeA
    })
  }, [dateFilteredExpenses, selectedDate, timeRange])

  // Pagination for expenses
  const totalPages = Math.ceil(filteredExpenses.length / itemsPerPage)
  const paginatedExpenses = React.useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage
    return filteredExpenses.slice(startIndex, startIndex + itemsPerPage)
  }, [currentPage, filteredExpenses])

  // Generate page numbers with ellipsis
  const getPageNumbers = () => {
    const pages: (number | 'ellipsis')[] = []
    
    if (totalPages <= 3) {
      // Show all pages if total is 3 or less
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i)
      }
    } else {
      // More than 3 pages - show exactly 3 page numbers, then ellipsis, then last
      // Determine which 3 consecutive pages to show around current page
      let startPage: number
      let endPage: number
      
      if (currentPage <= 2) {
        // Near the start: show pages 1, 2, 3
        startPage = 1
        endPage = 3
      } else if (currentPage >= totalPages - 1) {
        // Near the end: show last 3 pages including the last page
        startPage = totalPages - 2
        endPage = totalPages
      } else {
        // In the middle: show current-1, current, current+1
        startPage = currentPage - 1
        endPage = currentPage + 1
      }
      
      // Show exactly 3 pages
      for (let i = startPage; i <= endPage; i++) {
        pages.push(i)
      }
      
      // Show ellipsis if the last page is not already in the displayed pages
      const isLastPageShown = endPage >= totalPages
      if (!isLastPageShown) {
        pages.push('ellipsis')
      }
    }
    
    return pages
  }

  // Reset to page 1 when selected date changes
  React.useEffect(() => {
    setCurrentPage(1)
  }, [selectedDate])

  // Clear selected date when time range or date filter changes
  React.useEffect(() => {
    setSelectedDate(null)
  }, [timeRange, dateFilter])

  // Handle chart point click
  const handleChartClick = (data: any) => {
    if (data && data.activePayload && data.activePayload[0]) {
      const clickedData = data.activePayload[0].payload
      const clickedDate = clickedData.date
      
      // Toggle: if same date clicked, deselect it
      if (selectedDate === clickedDate) {
        setSelectedDate(null)
            } else {
              setSelectedDate(clickedDate)
            }
    }
  }

  // Custom dot component for clickable data points
  const CustomDot = React.useCallback((props: any) => {
    const { cx, cy, payload } = props
    if (!payload) return null
    
    const isSelected = selectedDate === payload.date
    
    return (
      <g>
        {/* Invisible larger clickable area */}
        <circle
          cx={cx}
          cy={cy}
          r={12}
          fill="transparent"
          style={{ cursor: 'pointer' }}
          onClick={(e) => {
            e.stopPropagation()
            // Toggle selection
            if (isSelected) {
              setSelectedDate(null)
            } else {
              setSelectedDate(payload.date)
            }
          }}
        />
        {/* Visible dot only when selected */}
        {isSelected && (
          <circle
            cx={cx}
            cy={cy}
            r={5}
            fill="var(--color-expenses)"
            stroke="#fff"
            strokeWidth={2}
            style={{ cursor: 'pointer', pointerEvents: 'none' }}
          />
        )}
      </g>
    )
  }, [selectedDate])

  // Custom active dot component for hover state with click functionality
  const CustomActiveDot = React.useCallback((props: any) => {
    const { cx, cy, payload } = props
    if (!payload) return null
    
    const isSelected = selectedDate === payload.date
    
    // If this point is selected, don't show activeDot (CustomDot will show instead)
    if (isSelected) return null
    
    return (
      <g>
        {/* Large invisible vertical clickable area that covers the vertical line */}
        <rect
          x={cx - 10}
          y={0}
          width={20}
          height={280}
          fill="transparent"
          style={{ cursor: 'pointer' }}
          onClick={(e) => {
            e.stopPropagation()
            // Select this data point
            setSelectedDate(payload.date)
          }}
        />
        {/* Visible hover dot */}
        <circle
          cx={cx}
          cy={cy}
          r={4}
          fill="var(--color-expenses)"
          stroke="#fff"
          strokeWidth={1.5}
          style={{ cursor: 'pointer', pointerEvents: 'none' }}
        />
      </g>
    )
  }, [selectedDate])

  return (
    <Card className="pt-0">
      <CardContent className="px-2 pt-6 sm:px-6">
        {/* Date Filter Badges */}
        <div className="flex items-center gap-3 mb-4">
          <span
            className={`transition-all inline-flex items-center text-xs rounded-full border-0 cursor-pointer px-3 py-1.5 ${
              dateFilter === "all"
                ? "bg-slate-700 text-white hover:bg-slate-800"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200"
            }`}
            onClick={() => setDateFilter("all")}
          >
            All
          </span>
          {currentMonthHasRecords && (
            <span
              className={`transition-all inline-flex items-center text-xs rounded-full border-0 cursor-pointer px-3 py-1.5 ${
                dateFilter === "current"
                  ? "bg-slate-700 text-white hover:bg-slate-800"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
              onClick={() => setDateFilter("current")}
            >
              This Month
            </span>
          )}
          {monthBadges.map((month) => (
            <span
              key={month.value}
              className={`transition-all inline-flex items-center text-xs rounded-full border-0 cursor-pointer px-3 py-1.5 ${
                dateFilter === month.value
                  ? "bg-slate-700 text-white hover:bg-slate-800"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
              onClick={() => setDateFilter(month.value)}
            >
              {month.label}
            </span>
          ))}
          {Object.keys(getOtherMonthsGrouped).length > 0 && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="h-9 w-9">
                  <MoreVertical className="h-5 w-5 text-slate-700" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56 max-h-[300px] overflow-y-auto">
                {Object.keys(getOtherMonthsGrouped)
                  .sort((a, b) => parseInt(b) - parseInt(a))
                  .map((year, index, array) => (
                    <React.Fragment key={year}>
                      <DropdownMenuLabel>{year}</DropdownMenuLabel>
                      {getOtherMonthsGrouped[parseInt(year)].map((month) => (
                        <DropdownMenuItem
                          key={month.value}
                          onClick={() => setDateFilter(month.value)}
                          className="cursor-pointer"
                        >
                          {month.label}
                        </DropdownMenuItem>
                      ))}
                      {index < array.length - 1 && <DropdownMenuSeparator />}
                    </React.Fragment>
                  ))}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>

        {/* Header with Title and Icon Buttons */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex flex-col">
            <h3 className="text-4xl font-bold text-gray-900">
              ${totalExpenses.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </h3>
            <p className="text-xs text-gray-600 mt-1">{totalExpensesLabel}</p>
          </div>
          <div className="flex items-center gap-2">
            <AddExpenseDialog iconOnly />
            <AddManyExpensesDialog iconOnly />
            <DropdownMenu>
              <Tooltip>
                <TooltipTrigger asChild>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" className="h-9 w-9 cursor-pointer">
                      <Calendar className="h-5 w-5" />
                    </Button>
                  </DropdownMenuTrigger>
                </TooltipTrigger>
                <TooltipContent>
                  <p>Chart Type</p>
                </TooltipContent>
              </Tooltip>
              <DropdownMenuContent align="end" className="w-40">
                <DropdownMenuRadioGroup value={timeRange} onValueChange={setTimeRange}>
                  <DropdownMenuRadioItem value="day">
                    By day
                  </DropdownMenuRadioItem>
                  <DropdownMenuRadioItem value="month">
                    By month
                  </DropdownMenuRadioItem>
                  <DropdownMenuRadioItem value="year">
                    By year
                  </DropdownMenuRadioItem>
                </DropdownMenuRadioGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        {/* Chart Section */}
        <ChartContainer
          config={chartConfig}
          className="aspect-auto h-[280px] w-full pt-4 [&_*]:outline-none"
        >
          <AreaChart 
            data={filteredData} 
            margin={{ top: 20, right: 10, left: 10, bottom: 0 }} 
            style={{ overflow: 'visible' }}
            onClick={handleChartClick}
          >
            <defs>
              <linearGradient id="fillExpenses" x1="0" y1="0" x2="0" y2="1">
                <stop
                  offset="5%"
                  stopColor="var(--color-expenses)"
                  stopOpacity={0.8}
                />
                <stop
                  offset="95%"
                  stopColor="var(--color-expenses)"
                  stopOpacity={0.1}
                />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} strokeOpacity={0} />
            <XAxis
              dataKey="date"
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              minTickGap={32}
              allowDataOverflow={false}
              tickFormatter={(value) => {
                if (timeRange === "day") {
                  const date = new Date(value)
                  return date.toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                  })
                } else if (timeRange === "month") {
                  const [, month] = value.split('-')
                  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
                  return monthNames[parseInt(month) - 1]
                } else if (timeRange === "year") {
                  return value // Just return the year
                }
                return value
              }}
            />
            <YAxis
              hide
              domain={[0, 'dataMax']}
            />
            <ChartTooltip
              cursor={{ stroke: 'var(--color-expenses)', strokeWidth: 1 }}
              content={
                <ChartTooltipContent
                  labelFormatter={(value) => {
                    if (timeRange === "day") {
                      return new Date(value).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })
                    } else if (timeRange === "month") {
                      const [year, month] = value.split('-')
                      const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
                      return `${monthNames[parseInt(month) - 1]} ${year}`
                    } else if (timeRange === "year") {
                      return value
                    }
                    return value
                  }}
                  indicator="dot"
                  formatter={(value) => {
                    return `$${value}`
                  }}
                />
              }
            />
            <Area
              dataKey="expenses"
              type="monotone"
              fill="url(#fillExpenses)"
              stroke="var(--color-expenses)"
              strokeWidth={1.5}
              isAnimationActive={false}
              style={{ outline: 'none', cursor: 'pointer' }}
              dot={CustomDot}
              activeDot={CustomActiveDot}
              baseValue={0}
            />
          </AreaChart>
        </ChartContainer>


        {/* Selected Date Indicator */}
        {selectedDate && (
          <div className="mt-4 px-2">
            <div className="flex items-center justify-between bg-blue-50 border border-blue-200 rounded-lg px-3 py-2">
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium text-blue-900">
                  Showing expenses for: 
                </span>
                <span className="text-sm font-semibold text-blue-700">
                  {timeRange === "day" 
                    ? new Date(selectedDate).toLocaleDateString("en-US", {
                        month: "long",
                        day: "numeric",
                        year: "numeric",
                      })
                    : timeRange === "month"
                    ? (() => {
                        const [year, month] = selectedDate.split('-')
                        const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
                        return `${monthNames[parseInt(month) - 1]} ${year}`
                      })()
                    : selectedDate
                  }
                </span>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setSelectedDate(null)}
                className="h-6 px-2 text-xs text-blue-700 hover:text-blue-900"
              >
                Clear
              </Button>
            </div>
          </div>
        )}

        {/* Expenses Content - Latest Expenses List */}
        <div className="mt-6 flex flex-col">
            <div className="space-y-1 px-2">
              {paginatedExpenses.length > 0 ? (
                paginatedExpenses.map((expense) => (
                  <div 
                    key={expense.id} 
                    className="flex items-center justify-between py-1.5 rounded px-2 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className="w-3 h-3 rounded-sm"
                        style={{ backgroundColor: expense.color || '#888888' }}
                      />
                      <div className="flex flex-col">
                        <span 
                          className="text-sm font-medium text-gray-700 cursor-pointer hover:underline"
                          onClick={() => {
                            setEditingExpense(expense);
                            setDialogOpen(true);
                          }}
                        >
                          {expense.description}
                        </span>
                        <span className="text-xs text-gray-500">
                          {new Date(expense.date).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric'
                          })} • {expense.tags && expense.tags.length > 0 ? expense.tags.join(', ') : 'No tags'}
                        </span>
                      </div>
                    </div>
                    <span className="text-sm font-semibold text-gray-900">
                      ${expense.amount.toFixed(2)}
                    </span>
                  </div>
                ))
              ) : (
                <div className="text-center py-4 text-sm text-gray-500">
                  No expenses found
                </div>
              )}
            </div>
          </div>

        {/* Pagination - Right side of card */}
        {paginatedExpenses.length > 0 && totalPages > 1 && (
          <div className="flex justify-end items-center mt-4">
            <Pagination className="!mx-0 !w-auto !justify-end">
              <PaginationContent>
                <PaginationItem>
                  <PaginationPrevious
                    href="#"
                    onClick={(e) => {
                      e.preventDefault()
                      if (currentPage > 1) {
                        setCurrentPage(prev => prev - 1)
                      }
                    }}
                    className={`h-8 px-2 text-xs [&>span]:hidden ${currentPage === 1 ? 'pointer-events-none opacity-50' : ''}`}
                  />
                </PaginationItem>
                {getPageNumbers().map((page, index) => (
                  <PaginationItem key={index}>
                    {page === 'ellipsis' ? (
                      <PaginationEllipsis className="h-8 w-8" />
                    ) : (
                      <PaginationLink
                        href="#"
                        onClick={(e) => {
                          e.preventDefault()
                          setCurrentPage(page)
                        }}
                        isActive={currentPage === page}
                        size="icon"
                        className="h-8 w-8 text-xs"
                      >
                        {page}
                      </PaginationLink>
                    )}
                  </PaginationItem>
                ))}
                <PaginationItem>
                  <PaginationNext
                    href="#"
                    onClick={(e) => {
                      e.preventDefault()
                      if (currentPage < totalPages) {
                        setCurrentPage(prev => prev + 1)
                      }
                    }}
                    className={`h-8 px-2 text-xs [&>span]:hidden ${currentPage === totalPages ? 'pointer-events-none opacity-50' : ''}`}
                  />
                </PaginationItem>
              </PaginationContent>
            </Pagination>
          </div>
        )}
      </CardContent>
      
      {/* Edit Expense Dialog */}
      <AddExpenseDialog
        expense={editingExpense}
        open={dialogOpen}
        onOpenChange={(open) => {
          setDialogOpen(open);
          if (!open) {
            setEditingExpense(null);
          }
        }}
      />
    </Card>
  )
}
