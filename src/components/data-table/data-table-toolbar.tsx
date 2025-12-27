import type { Table } from "@tanstack/react-table"
import { X } from "lucide-react"

import { Button } from "@pureui/button"
import { DataTableFacetedFilter } from "./data-table-faceted-filter"

interface DataTableToolbarProps<TData> {
  table: Table<TData>
}

export function DataTableToolbar<TData>({
  table,
}: DataTableToolbarProps<TData>) {
  const isFiltered = table.getState().columnFilters.length > 0

  return (
    <div className="flex items-center justify-between gap-2">
      <div className="flex flex-1 items-center space-x-2">
        {table.getAllColumns().map((column) => {
          const meta = column.columnDef.meta as any
          if (!meta?.enableColumnFilter) return null

          if (meta.variant === "multiSelect") {
            return (
              <DataTableFacetedFilter
                key={column.id}
                column={column}
                title={meta.label}
                options={meta.options}
              />
            )
          }

          return null
        })}
        {isFiltered && (
          <Button
            variant="ghost"
            onClick={() => table.resetColumnFilters()}
            className="h-8 px-2 lg:px-3"
          >
            Reset
            <X />
          </Button>
        )}
      </div>
    </div>
  )
}

