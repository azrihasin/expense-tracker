import * as React from "react"
import type { Column } from "@tanstack/react-table"
import { Check, PlusCircle } from "lucide-react"

import { cn } from "@/lib/utils"
import { Badge } from "@pureui/badge"
import { Button } from "@pureui/button"

interface DataTableFacetedFilterProps<TData, TValue> {
  column?: Column<TData, TValue>
  title?: string
  options: {
    label: string
    value: string
    icon?: React.ComponentType<{ className?: string }>
  }[]
}

export function DataTableFacetedFilter<TData, TValue>({
  column,
  title,
  options,
}: DataTableFacetedFilterProps<TData, TValue>) {
  const [open, setOpen] = React.useState(false)
  const selectedValues = new Set(column?.getFilterValue() as string[])

  return (
    <div className="relative">
      <Button
        variant="outline"
        size="sm"
        className="h-8 border-slate-700"
        onClick={() => setOpen(!open)}
      >
        <PlusCircle className="mr-2 h-4 w-4" />
        {title}
        {selectedValues?.size > 0 && (
          <>
            <div className="mx-2 h-4 w-[1px] bg-slate-700" />
            <Badge variant="secondary" className="rounded-sm px-1 font-normal">
              {selectedValues.size}
            </Badge>
          </>
        )}
      </Button>
      {open && (
        <div className="absolute z-50 mt-2 w-[200px] rounded-md border border-slate-700 bg-slate-900 p-2 shadow-md">
          <div className="space-y-1">
            {options.map((option) => {
              const isSelected = selectedValues.has(option.value)
              return (
                <div
                  key={option.value}
                  onClick={() => {
                    if (isSelected) {
                      selectedValues.delete(option.value)
                    } else {
                      selectedValues.add(option.value)
                    }
                    const filterValues = Array.from(selectedValues)
                    column?.setFilterValue(
                      filterValues.length ? filterValues : undefined
                    )
                  }}
                  className="flex cursor-pointer items-center space-x-2 rounded-sm px-2 py-1.5 text-sm hover:bg-slate-800"
                >
                  <div
                    className={cn(
                      "mr-2 flex h-4 w-4 items-center justify-center rounded-sm border border-slate-700",
                      isSelected
                        ? "bg-primary text-primary-foreground"
                        : "opacity-50"
                    )}
                  >
                    {isSelected && <Check className="h-4 w-4" />}
                  </div>
                  {option.icon && (
                    <option.icon className="mr-2 h-4 w-4 text-slate-400" />
                  )}
                  <span className="text-slate-200">{option.label}</span>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}

