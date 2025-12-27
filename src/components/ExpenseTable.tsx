"use client"

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { RiArrowLeftSLine, RiArrowRightSLine } from '@remixicon/react';
import {
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  getPaginationRowModel,
  useReactTable,
} from '@tanstack/react-table';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from '@tremor/react';
import { type ColumnDef } from "@tanstack/react-table"
import { Badge } from "@pureui/badge"
import { Trash2, Plus, MoreVertical, Search } from "lucide-react"
import { Input } from "@/components/ui/input"
import { useExpenseStore } from "@/store/expenseStore"
import { useTagStore } from "@/store/tagStore"
import { AddExpenseDialog } from "@/components/AddExpenseDialog"
import type { Expense } from "@/lib/db"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

export type { Expense }

function classNames(...classes: (string | undefined | null | false)[]): string {
  return classes.filter(Boolean).join(' ');
}

const PaginationButton = ({ onClick, disabled, children }: { onClick: () => void; disabled: boolean; children: React.ReactNode }) => {
  return (
    <button
      type="button"
      className="group px-3 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-50 hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
      onClick={onClick}
      disabled={disabled}
    >
      {children}
    </button>
  );
};

function IndeterminateCheckbox({ 
  indeterminate, 
  className, 
  ...rest 
}: { 
  indeterminate?: boolean; 
  className?: string;
  checked?: boolean;
  onChange?: (e: React.ChangeEvent<HTMLInputElement>) => void;
  disabled?: boolean;
}) {
  const ref = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (typeof indeterminate === 'boolean' && ref.current) {
      ref.current.indeterminate = !rest.checked && indeterminate;
    }
  }, [ref, indeterminate, rest.checked]);

  return (
    <input
      type="checkbox"
      ref={ref}
      className={classNames(
        'size-4 rounded border-tremor-border text-tremor-brand shadow-tremor-input focus:ring-tremor-brand-muted dark:border-dark-tremor-border dark:bg-dark-tremor-background dark:text-dark-tremor-brand dark:shadow-dark-tremor-input dark:focus:ring-dark-tremor-brand-muted',
        className,
      )}
      {...rest}
    />
  );
}

export function ExpenseTable() {
  const { expenses, isLoading, error, loadExpenses, deleteExpense, addExpense } = useExpenseStore()
  const { tags, getTagColor, loadTags } = useTagStore()
  
  const [dateFilter, setDateFilter] = React.useState<string>("all")
  const [searchQuery, setSearchQuery] = React.useState<string>("")
  const [editingExpense, setEditingExpense] = React.useState<Expense | null>(null)
  const [dialogOpen, setDialogOpen] = React.useState(false)
  const [rowSelection, setRowSelection] = useState({})
  const [pagination, setPagination] = useState({
    pageIndex: 0,
    pageSize: 5,
  })

  // Load expenses and tags on mount
  React.useEffect(() => {
    loadExpenses()
    loadTags()
  }, [loadExpenses, loadTags])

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

  // Filter data based on selected date filter and search query
  const filteredData = React.useMemo(() => {
    let data = expenses
    
    // Apply date filter
    if (dateFilter !== "all") {
      if (dateFilter === "current") {
        const now = new Date()
        const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`
        data = data.filter((expense) => expense.date.startsWith(currentMonth))
      } else {
        data = data.filter((expense) => expense.date.startsWith(dateFilter))
      }
    }
    
    // Apply search query across all columns
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase().trim()
      data = data.filter((expense) => {
        // Search in description
        const description = (expense.description || "").toLowerCase()
        // Search in amount
        const amount = expense.amount.toString().toLowerCase()
        // Search in date
        const date = expense.date.toLowerCase()
        // Search in notes
        const notes = (expense.notes || "").toLowerCase()
        // Search in tags
        const tags = (expense.tags || []).join(" ").toLowerCase()
        
        return (
          description.includes(query) ||
          amount.includes(query) ||
          date.includes(query) ||
          notes.includes(query) ||
          tags.includes(query)
        )
      })
    }
    
    return data
  }, [dateFilter, expenses, searchQuery])


  // Create columns with Tremor table format
  const columns = useMemo<ColumnDef<Expense>[]>(() => {
    return [
      {
        id: 'select',
        header: ({ table }) => (
          <IndeterminateCheckbox
            {...{
              checked: table.getIsAllRowsSelected(),
              indeterminate: table.getIsSomeRowsSelected(),
              onChange: table.getToggleAllRowsSelectedHandler(),
            }}
          />
        ),
        cell: ({ row }) => (
          <IndeterminateCheckbox
            {...{
              checked: row.getIsSelected(),
              disabled: !row.getCanSelect(),
              indeterminate: row.getIsSomeSelected(),
              onChange: row.getToggleSelectedHandler(),
            }}
          />
        ),
        enableSorting: false,
        meta: {
          align: 'text-left',
        } as { align: string },
      } as ColumnDef<Expense>,
      {
        header: 'Description',
        accessorKey: 'description',
        enableSorting: true,
        cell: ({ row }) => (
          <span 
            className="cursor-pointer text-sm outline-none"
            onClick={(e) => {
              e.stopPropagation()
              setEditingExpense(row.original)
              setDialogOpen(true)
            }}
          >
            {row.getValue("description") || "-"}
          </span>
        ),
        meta: {
          align: 'text-left',
        } as { align: string },
      },
      {
        header: 'Tags',
        accessorKey: 'tags',
        enableSorting: false,
        cell: ({ row }) => {
          const expenseTags = row.original.tags || []
          if (expenseTags.length === 0) return <span className="text-muted-foreground text-sm">-</span>
          
          // Helper to normalize tag for comparison (matches store logic)
          const normalizeTag = (tag: string) => tag.trim().toLowerCase()
          
          return (
            <div className="flex flex-wrap gap-1">
              {expenseTags.map((tag, idx) => {
                // Get color from reactive tags array in store
                const normalizedTag = normalizeTag(tag)
                const tagFromStore = tags.find(t => normalizeTag(t.name) === normalizedTag)
                const tagColor = tagFromStore?.color || getTagColor(tag)
                
                return (
                  <Badge
                    key={idx}
                    variant="secondary"
                    className="text-xs"
                    style={{
                      backgroundColor: tagColor || undefined,
                    }}
                  >
                    {tag}
                  </Badge>
                )
              })}
            </div>
          )
        },
        meta: {
          align: 'text-left',
        } as { align: string },
      },
      {
        header: 'Amount',
        accessorKey: 'amount',
        enableSorting: true,
        cell: ({ row }) => {
          const amount = row.getValue("amount") as number
          return <span className="text-sm">${amount.toFixed(2)}</span>
        },
        meta: {
          align: 'text-right',
        } as { align: string },
      },
      {
        header: 'Date',
        accessorKey: 'date',
        enableSorting: true,
        cell: ({ row }) => {
          const dateString = row.getValue("date") as string
          return <span className="text-sm">{new Date(dateString).toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric",
          })}</span>
        },
        meta: {
          align: 'text-left',
        } as { align: string },
      },
      {
        header: 'Notes',
        accessorKey: 'notes',
        enableSorting: false,
        minSize: 150,
        size: 200,
        cell: ({ row }) => {
          const notes = row.getValue("notes") as string | undefined
          return <span className="text-sm">{notes || "-"}</span>
        },
        meta: {
          align: 'text-left',
        } as { align: string },
      },
    ] as ColumnDef<Expense>[]
  }, [tags, getTagColor])

  // Handle row addition (single row)
  const handleRowAdd = React.useCallback(() => {
    // Open dialog in add mode (not edit mode)
    setEditingExpense(null)
    setDialogOpen(true)
  }, [])

  // Configure table with Tremor
  const table = useReactTable({
    data: filteredData,
    columns,
    enableRowSelection: true,
    onRowSelectionChange: setRowSelection,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    state: {
      rowSelection,
      pagination,
    },
    onPaginationChange: setPagination,
    initialState: {
      pagination: {
        pageSize: 5,
      },
      sorting: [
        {
          id: 'date',
          desc: true, // Sort by date descending (latest first)
        },
      ],
    },
    getRowId: (row) => row.id,
  })

  // Handle delete selected rows
  const handleDeleteSelected = React.useCallback(() => {
    const selectedRows = table.getSelectedRowModel().rows
    if (selectedRows.length === 0) return
    
    selectedRows.forEach(row => {
      deleteExpense(row.original.id)
    })
    setRowSelection({})
  }, [table, deleteExpense])

  const selectedRowCount = table.getSelectedRowModel().rows.length

  // Show loading state
  if (isLoading && expenses.length === 0) {
    return (
      <div className="w-full flex items-center justify-center py-12">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mx-auto mb-4"></div>
          <p className="text-sm text-gray-600">Loading expenses...</p>
        </div>
      </div>
    )
  }

  // Show error state
  if (error && expenses.length === 0) {
    return (
      <div className="w-full flex items-center justify-center py-12">
        <div className="text-center">
          <p className="text-sm text-red-600 mb-4">Error: {error}</p>
          <button
            onClick={() => loadExpenses()}
            className="h-7 bg-white border border-gray-300 text-gray-900 hover:bg-gray-100 text-xs px-3 rounded"
          >
            Retry
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="w-full">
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

      {/* Action Buttons and Search Bar */}
      <div className="flex items-center justify-between gap-2 mb-4">
        {/* Search Bar */}
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-2 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search all columns..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-8 h-9 outline-none focus:outline-none focus-visible:outline-none focus-visible:ring-0 focus-visible:ring-offset-0"
          />
        </div>
        
        {/* Action Buttons */}
        <div className="flex items-center gap-2">
          {selectedRowCount > 0 && (
            <Button
              variant="outline"
              size="sm"
              onClick={handleDeleteSelected}
              className="h-9 border-red-500 text-red-500 hover:bg-red-50 hover:text-red-600 hover:border-red-600"
            >
              <Trash2 className="h-4 w-4 mr-2 text-red-500" />
              Delete ({selectedRowCount})
            </Button>
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={handleRowAdd}
            className="h-9"
          >
            <Plus className="h-4 w-4 mr-2" />
            Add Expense
          </Button>
        </div>
      </div>

      {/* Tremor Table */}
      <Table className="text-sm">
        <TableHead>
          {table.getHeaderGroups().map((headerGroup) => (
            <TableRow
              key={headerGroup.id}
              className="border-b border-tremor-border dark:border-dark-tremor-border"
            >
              {headerGroup.headers.map((header) => (
                <TableHeaderCell
                  key={header.id}
                  scope="col"
                  className={classNames(
                    (header.column.columnDef.meta as { align?: string })?.align,
                    "py-4 text-sm",
                    header.column.id === 'notes' ? "min-w-[150px]" : ""
                  )}
                  style={header.column.id === 'notes' ? { 
                    minWidth: '150px'
                  } : undefined}
                >
                  {header.column.getCanSort() ? (
                    <button
                      onClick={header.column.getToggleSortingHandler()}
                      className="flex items-center gap-2 hover:opacity-80 text-sm"
                    >
                      {flexRender(
                        header.column.columnDef.header,
                        header.getContext(),
                      )}
                      {{
                        asc: ' ↑',
                        desc: ' ↓',
                      }[header.column.getIsSorted() as string] ?? null}
                    </button>
                  ) : (
                    flexRender(
                      header.column.columnDef.header,
                      header.getContext(),
                    )
                  )}
                </TableHeaderCell>
              ))}
            </TableRow>
          ))}
        </TableHead>
        <TableBody>
          {table.getRowModel().rows.map((row) => (
            <TableRow
              key={row.id}
              onClick={() => row.toggleSelected(!row.getIsSelected())}
              className="select-none hover:bg-tremor-background-muted hover:dark:bg-dark-tremor-background-muted"
            >
              {row.getVisibleCells().map((cell, index) => (
                <React.Fragment key={cell.id}>
                  <TableCell
                    key={cell.id}
                    className={classNames(
                      row.getIsSelected()
                        ? 'bg-tremor-background-muted dark:bg-dark-tremor-background-muted'
                        : '',
                      (cell.column.columnDef.meta as { align?: string })?.align,
                      'relative text-sm',
                      cell.column.id === 'notes' ? "min-w-[150px]" : ""
                    )}
                    style={cell.column.id === 'notes' ? { 
                      minWidth: '150px'
                    } : undefined}
                  >
                    {index === 0 && row.getIsSelected() && (
                      <div className="absolute inset-y-0 left-0 w-0.5 bg-tremor-brand dark:bg-dark-tremor-brand" />
                    )}
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </TableCell>
                </React.Fragment>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>

      {/* Pagination Controls */}
      <div className="mt-10 flex items-center justify-between">
        <p className="text-sm tabular-nums text-gray-600 dark:text-gray-400">
          Page{' '}
          <span className="font-medium text-gray-900 dark:text-gray-100">{`${
            table.getState().pagination.pageIndex + 1
          }`}</span>{' '}
          of
          <span className="font-medium text-gray-900 dark:text-gray-100">
            {' '}
            {`${table.getPageCount()}`}
          </span>
        </p>
        <div className="inline-flex items-center rounded-lg bg-gray-100 shadow-sm ring-1 ring-inset ring-gray-200 dark:bg-gray-800 dark:ring-gray-700">
          <PaginationButton
            onClick={() => table.previousPage()}
            disabled={!table.getCanPreviousPage()}
          >
            <span className="sr-only">Previous</span>
            <RiArrowLeftSLine
              className="size-5 text-gray-600 group-hover:text-gray-900 dark:text-gray-400 dark:group-hover:text-gray-100"
              aria-hidden={true}
            />
          </PaginationButton>
          <span
            className="h-5 border-r border-gray-300 dark:border-gray-600"
            aria-hidden={true}
          />
          <PaginationButton
            onClick={() => table.nextPage()}
            disabled={!table.getCanNextPage()}
          >
            <span className="sr-only">Next</span>
            <RiArrowRightSLine
              className="size-5 text-gray-600 group-hover:text-gray-900 dark:text-gray-400 dark:group-hover:text-gray-100"
              aria-hidden={true}
            />
          </PaginationButton>
        </div>
      </div>
      
      {/* Edit Expense Dialog */}
      <AddExpenseDialog
        expense={editingExpense}
        open={dialogOpen}
        onOpenChange={(open) => {
          setDialogOpen(open)
          if (!open) {
            setEditingExpense(null)
          }
        }}
      />
    </div>
  )
}
