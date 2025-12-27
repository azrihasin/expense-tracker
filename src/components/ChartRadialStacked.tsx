"use client"

import * as React from "react"
import { Label, Pie, PieChart } from "recharts"

import type { ChartConfig } from "@/components/ui/chart"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart"
import { Card, CardContent } from "@/components/ui/card"

export const description = "A radial chart with stacked expense sections"

interface SpendingCategory {
  name: string
  value: number
  color: string
}

const spendingData: SpendingCategory[] = [
  { name: 'Housing', value: 2000, color: 'hsl(210, 100%, 65%)' },
  { name: 'Groceries', value: 450, color: 'hsl(200, 100%, 70%)' },
  { name: 'Foods', value: 600, color: 'hsl(160, 100%, 65%)' },
  { name: 'Health', value: 300, color: 'hsl(280, 80%, 65%)' },
  { name: 'Transport', value: 500, color: 'hsl(25, 100%, 60%)' },
  { name: 'Utilities', value: 250, color: 'hsl(40, 100%, 60%)' },
]

// Transform data for PieChart
const chartData = spendingData.map(item => ({
  name: item.name,
  value: item.value,
  fill: item.color,
}))

const chartConfig = {
  value: {
    label: "Value",
  },
  ...spendingData.reduce((acc, item) => {
    acc[item.name.toLowerCase()] = {
      label: item.name,
      color: item.color,
    }
    return acc
  }, {} as Record<string, { label: string; color: string }>),
} satisfies ChartConfig

export function ChartRadialStacked() {
  const totalSpend = React.useMemo(() => {
    return chartData.reduce((acc, curr) => acc + curr.value, 0)
  }, [])

  const valueFormatter = (number: number) => `$${Intl.NumberFormat('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(number)}`

  return (
    <Card className="pt-0 min-h-[600px] max-h-[calc(100vh-12rem)] overflow-hidden">
      <CardContent className="px-2 pt-6 pb-6 sm:px-6">
        <div className="flex flex-col items-center gap-8 w-full">
          {/* Chart Container */}
          <div className="relative w-full">
            <ChartContainer
              config={chartConfig}
              className="mx-auto aspect-square w-full max-w-[300px]"
            >
              <PieChart>
                <ChartTooltip
                  cursor={false}
                  content={<ChartTooltipContent hideLabel />}
                />
                <Pie
                  data={chartData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={80}
                  outerRadius={110}
                  strokeWidth={2}
                  stroke="hsl(0 0% 100%)"
                >
                  <Label
                    content={({ viewBox }) => {
                      if (viewBox && "cx" in viewBox && "cy" in viewBox) {
                        return (
                          <text x={viewBox.cx} y={viewBox.cy} textAnchor="middle">
                            <tspan
                              x={viewBox.cx}
                              y={(viewBox.cy || 0) - 12}
                              className="fill-gray-600 text-xs font-normal"
                            >
                              Total spend
                            </tspan>
                            <tspan
                              x={viewBox.cx}
                              y={(viewBox.cy || 0) + 8}
                              className="fill-gray-900 text-2xl font-bold"
                            >
                              {valueFormatter(totalSpend)}
                            </tspan>
                          </text>
                        )
                      }
                    }}
                  />
                </Pie>
              </PieChart>
            </ChartContainer>

            {/* Category Legend - Single Line */}
            <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 mt-6 px-4">
              {spendingData.map((category) => (
                <div
                  key={category.name}
                  className="flex items-center gap-2"
                >
                  <div
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: category.color }}
                  />
                  <span className="text-xs font-medium text-gray-700">
                    {category.name}
                  </span>
                  <span className="text-xs font-semibold text-gray-900">
                    {valueFormatter(category.value)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

