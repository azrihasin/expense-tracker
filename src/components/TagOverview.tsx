import React, { useMemo, useState } from 'react'
import { useExpenseStore } from '@/store/expenseStore'
import { useTagStore } from '@/store/tagStore'
import { Popover } from '@/components/ui/popover'
import {
  ColorPicker,
  ColorPickerAlphaSlider,
  ColorPickerArea,
  ColorPickerContent,
  ColorPickerEyeDropper,
  ColorPickerFormatSelect,
  ColorPickerHueSlider,
  ColorPickerInput,
  ColorPickerTrigger,
} from '@/components/ui/color-picker'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { ScrollArea } from '@/components/ui/scroll-area'
import { parseColor } from '@react-stately/color'
import { Area, AreaChart, XAxis } from 'recharts'
import { Calendar, MoreVertical, ArrowLeft } from 'lucide-react'
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/ui/chart'
import type { ChartConfig } from '@/components/ui/chart'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu'
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination'
import { AddExpenseDialog } from '@/components/AddExpenseDialog'
import type { Expense } from '@/lib/db'

interface TagSummary {
  tagName: string
  totalAmount: number
  expenseCount: number
  expenses: Array<{
    id: string
    description: string
    amount: number
    date: string
  }>
}

const chartConfig = {
  expenses: {
    label: "Expenses",
    color: "hsl(var(--chart-1))",
  },
} satisfies ChartConfig

export function TagOverview() {
  const { expenses } = useExpenseStore()
  const { tags, setTagColor, getTagColor } = useTagStore()
  const [colorPickerOpen, setColorPickerOpen] = useState<string | null>(null)
  const [selectedColor, setSelectedColor] = useState<string>('#000000')
  const [searchQuery, setSearchQuery] = useState<string>('')
  const [selectedTag, setSelectedTag] = useState<string | null>(null)
  const [timeRange, setTimeRange] = useState<'day' | 'month' | 'year'>('day')
  const [dateFilter, setDateFilter] = useState<string>('all')
  const [currentPage, setCurrentPage] = useState(1)
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)
  const itemsPerPage = 5

  const tagSummaries = useMemo(() => {
    const summaryMap = new Map<string, TagSummary>()

    // Initialize all tags
    tags.forEach(tag => {
      summaryMap.set(tag.name, {
        tagName: tag.name,
        totalAmount: 0,
        expenseCount: 0,
        expenses: []
      })
    })

    // Process expenses
    expenses.forEach(expense => {
      if (expense.tags && expense.tags.length > 0) {
        expense.tags.forEach(tag => {
          const normalizedTag = tag.toLowerCase()
          const summary = summaryMap.get(normalizedTag)
          
          if (summary) {
            summary.totalAmount += expense.amount
            summary.expenseCount += 1
            summary.expenses.push({
              id: expense.id,
              description: expense.description,
              amount: expense.amount,
              date: expense.date
            })
          } else {
            // Tag exists in expense but not in tag store (shouldn't happen normally)
            // Use original tag text to preserve emoji and casing
            summaryMap.set(normalizedTag, {
              tagName: tag, // Preserve original tag text including emoji
              totalAmount: expense.amount,
              expenseCount: 1,
              expenses: [{
                id: expense.id,
                description: expense.description,
                amount: expense.amount,
                date: expense.date
              }]
            })
          }
        })
      }
    })

    // Helper function to check if a tag has an emoji
    const hasEmoji = (text: string): boolean => {
      // Unicode ranges for emojis
      const emojiRegex = /[\u{1F300}-\u{1F9FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]|[\u{1F900}-\u{1F9FF}]|[\u{1F1E0}-\u{1F1FF}]|[\u{1FA00}-\u{1FAFF}]/u
      return emojiRegex.test(text)
    }

    // Convert to array and sort: tags with emojis first, then by total amount (descending)
    return Array.from(summaryMap.values())
      .filter(summary => summary.expenseCount > 0)
      .sort((a, b) => {
        const aHasEmoji = hasEmoji(a.tagName)
        const bHasEmoji = hasEmoji(b.tagName)
        
        // If one has emoji and the other doesn't, emoji comes first
        if (aHasEmoji && !bHasEmoji) return -1
        if (!aHasEmoji && bHasEmoji) return 1
        
        // If both have emojis or both don't, sort by total amount (descending)
        return b.totalAmount - a.totalAmount
      })
  }, [expenses, tags])

  const totalAmount = useMemo(() => {
    return tagSummaries.reduce((sum, tag) => sum + tag.totalAmount, 0)
  }, [tagSummaries])

  // Filter tag summaries based on search query
  const filteredTagSummaries = useMemo(() => {
    if (!searchQuery.trim()) {
      return tagSummaries
    }
    
    const query = searchQuery.toLowerCase().trim()
    return tagSummaries.filter(summary => 
      summary.tagName.toLowerCase().includes(query)
    )
  }, [tagSummaries, searchQuery])

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount)
  }


  // Helper function to normalize tag for comparison (matches store logic)
  const normalizeTagForComparison = (tag: string): string => {
    return tag.trim().toLowerCase();
  }

  // Helper function to get tag color from store or fallback
  const getTagDisplayColor = (tagName: string) => {
    // First try to get from tags array in store (this will update reactively)
    const normalizedTag = normalizeTagForComparison(tagName);
    const tagFromStore = tags.find(t => normalizeTagForComparison(t.name) === normalizedTag);
    if (tagFromStore?.color) return tagFromStore.color;
    
    // Try getTagColor as fallback (checks localStorage directly)
    const storedColor = getTagColor(tagName);
    if (storedColor) return storedColor;
    
    // Fallback to default secondary grey color if no color is set
    return 'rgb(241, 245, 249)'; // bg-slate-100 - secondary grey color
  }

  const handleColorChange = (tagName: string, color: string) => {
    setTagColor(tagName, color);
  }

  const openColorPicker = (tagName: string) => {
    // Get current color from store, or use default grey
    const currentColor = getTagColor(tagName) || 'rgb(241, 245, 249)';
    setSelectedColor(currentColor);
    setColorPickerOpen(tagName);
  }

  const handleColorPickerClose = (tagName: string) => {
    // Save the color when closing
    if (selectedColor && /^#[0-9A-F]{6}$/i.test(selectedColor)) {
      handleColorChange(tagName, selectedColor);
    }
    setColorPickerOpen(null);
  }

  // Get all months that have records for the selected tag
  const getAllMonthsWithRecords = useMemo(() => {
    if (!selectedTag) return []
    
    const tagExpenses = expenses.filter(expense => 
      expense.tags?.some(tag => normalizeTagForComparison(tag) === normalizeTagForComparison(selectedTag))
    )
    
    const monthSet = new Set<string>()
    tagExpenses.forEach((expense) => {
      const yearMonth = expense.date.substring(0, 7)
      monthSet.add(yearMonth)
    })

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

    months.sort((a, b) => {
      if (a.year !== b.year) {
        return b.year - a.year
      }
      return b.month - a.month
    })

    return months
  }, [expenses, selectedTag])

  // Check if current month has records
  const now = new Date()
  const currentMonthValue = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`
  const currentMonthHasRecords = getAllMonthsWithRecords.some((month) => month.value === currentMonthValue)
  const monthsExcludingCurrent = getAllMonthsWithRecords.filter((month) => month.value !== currentMonthValue)
  const badgesToShow = 1 + (currentMonthHasRecords ? 1 : 0)
  const maxMonthBadges = 7 - badgesToShow
  const monthBadges = monthsExcludingCurrent.slice(0, maxMonthBadges)
  const otherMonths = monthsExcludingCurrent.slice(maxMonthBadges)

  const getOtherMonthsGrouped = useMemo(() => {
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

  // Filter expenses by selected tag and date filter
  const tagFilteredExpenses = useMemo(() => {
    if (!selectedTag) return []
    
    let filtered = expenses.filter(expense => 
      expense.tags?.some(tag => normalizeTagForComparison(tag) === normalizeTagForComparison(selectedTag))
    )
    
    if (dateFilter === "all") return filtered
    
    if (dateFilter === "current") {
      const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`
      return filtered.filter((expense) => expense.date.startsWith(currentMonth))
    }
    
    return filtered.filter((expense) => expense.date.startsWith(dateFilter))
  }, [expenses, selectedTag, dateFilter, now])

  // Generate chart data based on time range
  const chartData = useMemo(() => {
    if (!selectedTag || tagFilteredExpenses.length === 0) return []

    if (timeRange === "day") {
      const targetMonth = dateFilter === "current" 
        ? new Date()
        : dateFilter === "all"
        ? new Date()
        : new Date(dateFilter + "-01")
      const year = targetMonth.getFullYear()
      const month = targetMonth.getMonth()
      const daysInMonth = new Date(year, month + 1, 0).getDate()
      
      const data = []
      for (let day = 1; day <= daysInMonth; day++) {
        const date = new Date(year, month, day)
        const dateString = date.toISOString().split('T')[0]
        
        const dayExpenses = Math.max(0, tagFilteredExpenses
          .filter(expense => expense.date === dateString)
          .reduce((sum, expense) => sum + expense.amount, 0))
        
        data.push({
          date: dateString,
          expenses: dayExpenses,
        })
      }
      return data
    } else if (timeRange === "month") {
      const targetYear = dateFilter === "current"
        ? new Date().getFullYear()
        : dateFilter === "all"
        ? new Date().getFullYear()
        : parseInt(dateFilter.split("-")[0])
      
      const data = []
      for (let month = 0; month < 12; month++) {
        const dateString = `${targetYear}-${String(month + 1).padStart(2, '0')}`
        
        const monthExpenses = Math.max(0, tagFilteredExpenses
          .filter(expense => expense.date.startsWith(dateString))
          .reduce((sum, expense) => sum + expense.amount, 0))
        
        data.push({
          date: dateString,
          expenses: monthExpenses,
        })
      }
      return data
    } else if (timeRange === "year") {
      const years = new Set<number>()
      tagFilteredExpenses.forEach(expense => {
        const year = parseInt(expense.date.substring(0, 4))
        years.add(year)
      })
      
      const sortedYears = Array.from(years).sort((a, b) => a - b)
      const currentYear = new Date().getFullYear()
      const startYear = sortedYears.length > 0 ? Math.min(...sortedYears) : currentYear - 4
      const endYear = currentYear
      
      const data = []
      for (let year = startYear; year <= endYear; year++) {
        const yearExpenses = Math.max(0, tagFilteredExpenses
          .filter(expense => expense.date.startsWith(String(year)))
          .reduce((sum, expense) => sum + expense.amount, 0))
        
        data.push({
          date: String(year),
          expenses: yearExpenses,
        })
      }
      return data
    }
    
    return []
  }, [selectedTag, tagFilteredExpenses, timeRange, dateFilter])

  // Calculate total expenses for selected tag
  const totalTagExpenses = useMemo(() => {
    return tagFilteredExpenses.reduce((acc, expense) => acc + expense.amount, 0)
  }, [tagFilteredExpenses])

  // Get display label for total expenses
  const totalExpensesLabel = useMemo(() => {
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

  // Sort expenses by date (latest first)
  const sortedExpenses = useMemo(() => {
    return [...tagFilteredExpenses].sort((a, b) => {
      const timeA = a.createdAt ? new Date(a.createdAt).getTime() : new Date(a.date).getTime()
      const timeB = b.createdAt ? new Date(b.createdAt).getTime() : new Date(b.date).getTime()
      return timeB - timeA
    })
  }, [tagFilteredExpenses])

  // Pagination for expenses
  const totalPages = Math.ceil(sortedExpenses.length / itemsPerPage)
  const paginatedExpenses = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage
    return sortedExpenses.slice(startIndex, startIndex + itemsPerPage)
  }, [currentPage, sortedExpenses])

  // Generate page numbers with ellipsis
  const getPageNumbers = () => {
    const pages: (number | 'ellipsis')[] = []
    
    if (totalPages <= 3) {
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i)
      }
    } else {
      let startPage: number
      let endPage: number
      
      if (currentPage <= 2) {
        startPage = 1
        endPage = 3
      } else if (currentPage >= totalPages - 1) {
        startPage = totalPages - 2
        endPage = totalPages
      } else {
        startPage = currentPage - 1
        endPage = currentPage + 1
      }
      
      for (let i = startPage; i <= endPage; i++) {
        pages.push(i)
      }
      
      const isLastPageShown = endPage >= totalPages
      if (!isLastPageShown) {
        pages.push('ellipsis')
      }
    }
    
    return pages
  }

  // Reset to page 1 when date filter changes
  React.useEffect(() => {
    setCurrentPage(1)
  }, [dateFilter, timeRange])

  const handleTagClick = (tagName: string, e: React.MouseEvent) => {
    // Don't trigger if clicking on color picker button
    if ((e.target as HTMLElement).closest('button')) {
      return
    }
    
    setSelectedTag(tagName)
    setDateFilter('all')
    setTimeRange('day')
    setCurrentPage(1)
  }

  // Tag Detail View (when a tag is selected)
  if (selectedTag) {
    return (
      <Card className="pt-0 h-auto">
        <CardContent className="px-2 pt-6 sm:px-6 pb-6">
          {/* Back Button */}
          <div className="mb-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setSelectedTag(null)
                setDateFilter('all')
                setTimeRange('day')
                setCurrentPage(1)
              }}
              className="gap-2"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Tags
            </Button>
          </div>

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
                ${totalTagExpenses.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </h3>
              <p className="text-xs text-gray-600 mt-1">{totalExpensesLabel}</p>
            </div>
            <div className="flex items-center gap-2">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="h-9 w-9 cursor-pointer">
                    <Calendar className="h-5 w-5" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-40">
                  <DropdownMenuRadioGroup value={timeRange} onValueChange={(value) => setTimeRange(value as 'day' | 'month' | 'year')}>
                    <DropdownMenuRadioItem value="day">By day</DropdownMenuRadioItem>
                    <DropdownMenuRadioItem value="month">By month</DropdownMenuRadioItem>
                    <DropdownMenuRadioItem value="year">By year</DropdownMenuRadioItem>
                  </DropdownMenuRadioGroup>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>

          {/* Chart Section */}
          <ChartContainer
            config={chartConfig}
            className="aspect-auto h-[280px] w-full [&_svg]:outline-none [&_svg]:focus:outline-none [&_svg]:focus-visible:outline-none"
          >
            <AreaChart data={chartData}>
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
              <XAxis
                dataKey="date"
                tickLine={false}
                axisLine={false}
                tickMargin={8}
                minTickGap={32}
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
                    return value
                  }
                  return value
                }}
              />
              <ChartTooltip
                cursor={false}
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
                      return `$${Number(value).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                    }}
                  />
                }
              />
              <Area
                dataKey="expenses"
                type="monotone"
                fill="url(#fillExpenses)"
                stroke="var(--color-expenses)"
              />
            </AreaChart>
          </ChartContainer>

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
                          className="text-sm font-medium text-gray-700 cursor-pointer"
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

          {/* Pagination */}
          {totalPages > 1 && (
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
                      size="default"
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
                      size="default"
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

  // Tag Overview View (default)
  if (tagSummaries.length === 0) {
    return (
      <Card className="pt-0">
        <div className="px-6 pt-6 pb-6">
          <div className="flex flex-col items-center justify-center text-center py-20">
            <p className="text-tremor-default text-tremor-content dark:text-dark-tremor-content mb-2">No tags found</p>
            <p className="text-tremor-label text-tremor-content-subtle dark:text-dark-tremor-content-subtle">Start adding tags to your expenses to see an overview</p>
          </div>
        </div>
      </Card>
    )
  }

  return (
    <Card className="pt-0">
      <div className="px-6 pt-6 pb-6">
        <div className="flex flex-col gap-6">
          {/* Header with Total */}
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-tremor-title font-semibold text-tremor-content-strong dark:text-dark-tremor-content-strong">Tag Overview</h2>
              <p className="text-tremor-label text-tremor-content dark:text-dark-tremor-content mt-1">Expenses grouped by tags</p>
            </div>
          </div>

          {/* Search Box */}
          <div className="w-full">
            <Input
              type="text"
              placeholder="Search tags..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full"
            />
          </div>

          {/* Tag List */}
          <ScrollArea className="h-[420px] w-full px-1">
            <dl className="space-y-3 pr-2">
              {filteredTagSummaries.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-tremor-label text-tremor-content dark:text-dark-tremor-content">
                    No tags found matching "{searchQuery}"
                  </p>
                </div>
              ) : (
                filteredTagSummaries.map((summary) => {
                const percentage = totalAmount > 0 ? (summary.totalAmount / totalAmount) * 100 : 0
                const isColorPickerOpen = colorPickerOpen === summary.tagName
                // Get the current color from store - always use the tag's actual color for the button
                const tagColor = getTagDisplayColor(summary.tagName)
                // For ColorPicker value, use selectedColor if picker is open (for editing), otherwise use tag color
                const pickerColor = isColorPickerOpen ? selectedColor : tagColor

                return (
                  <Card
                    key={summary.tagName}
                    className="!p-0 w-full cursor-pointer"
                    onClick={(e) => handleTagClick(summary.tagName, e)}
                  >
                    <div className="flex items-center justify-between space-x-3 px-5 py-4">
                      <div className="flex items-center gap-2 flex-1 min-w-0">
                        {/* Color indicator with color picker */}
                        <Popover open={isColorPickerOpen} onOpenChange={(open) => {
                          if (!open) {
                            handleColorPickerClose(summary.tagName);
                          } else {
                            openColorPicker(summary.tagName);
                          }
                        }}>
                          <ColorPicker
                            value={parseColor(pickerColor)}
                            onChange={(color) => {
                              const hexColor = color.toString('hex');
                              setSelectedColor(hexColor);
                              handleColorChange(summary.tagName, hexColor);
                            }}
                          >
                            <ColorPickerTrigger asChild>
                              <Button
                                type="button"
                                className="w-6 h-6 rounded-lg shrink-0 cursor-pointer hover:ring-2 hover:ring-offset-1 transition-all p-0 border-2 border-gray-200 dark:border-gray-700"
                                style={{ backgroundColor: tagColor }}
                                onClick={(e) => {
                                  e.stopPropagation()
                                  openColorPicker(summary.tagName)
                                }}
                                aria-label={`Change color for ${summary.tagName}`}
                              />
                            </ColorPickerTrigger>
                            <ColorPickerContent className="p-2">
                              <ColorPickerArea className="h-32" />
                              <div className="flex items-center gap-1.5">
                                <ColorPickerEyeDropper 
                                  onColorChange={(hexColor) => {
                                    setSelectedColor(hexColor);
                                    handleColorChange(summary.tagName, hexColor);
                                  }}
                                />
                                <div className="flex flex-1 flex-col gap-1.5">
                                  <ColorPickerHueSlider channel="hue" />
                                  <ColorPickerAlphaSlider channel="alpha" />
                                </div>
                              </div>
                              <div className="flex items-center gap-1.5">
                                <ColorPickerFormatSelect />
                                <ColorPickerInput className="[&_input]:h-8 [&_input]:text-xs" />
                              </div>
                            </ColorPickerContent>
                          </ColorPicker>
                        </Popover>

                        {/* Tag info */}
                        <div className="truncate min-w-0">
                          <dt className="truncate text-sm font-medium text-tremor-content-strong dark:text-dark-tremor-content-strong">
                            {summary.tagName}
                          </dt>
                          <dd className="truncate text-xs text-tremor-content dark:text-dark-tremor-content">
                            {percentage.toFixed(1)}% of total tagged expenses
                          </dd>
                        </div>
                      </div>

                      {/* Value */}
                      <div className="flex items-center shrink-0">
                        <dd className="text-sm font-medium">
                          {formatCurrency(summary.totalAmount)}
                        </dd>
                      </div>
                    </div>
                  </Card>
                )
              }))}
            </dl>
          </ScrollArea>

          {/* Summary Stats */}
          <div className="border-t border-tremor-border pt-4 flex items-center justify-between text-tremor-label flex-shrink-0">
            <div className="text-tremor-content dark:text-dark-tremor-content">
              <span className="font-medium">
                {searchQuery.trim() ? `${filteredTagSummaries.length} of ${tagSummaries.length}` : tagSummaries.length}
              </span> unique tags
            </div>
            <div className="text-tremor-content dark:text-dark-tremor-content">
              <span className="font-medium">
                {filteredTagSummaries.reduce((sum, tag) => sum + tag.expenseCount, 0)}
              </span> tagged expenses
            </div>
          </div>
        </div>
      </div>
    </Card>
  )
}

