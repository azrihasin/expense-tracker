"use client"

import * as React from "react"
import { Label, PolarRadiusAxis, RadialBar, RadialBarChart } from "recharts"
import type { ChartConfig } from "@/components/ui/chart"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart"

interface SpendingCategory {
  name: string
  value: number
  color: string
}

const spendingData: SpendingCategory[] = [
  { name: 'Housing', value: 2000, color: '#3b82f6' }, // blue
  { name: 'Groceries', value: 450, color: '#60a5fa' }, // light blue
  { name: 'Foods', value: 600, color: '#10b981' }, // green
  { name: 'Health', value: 300, color: '#a855f7' }, // purple
  { name: 'Transport', value: 500, color: '#f97316' }, // orange
  { name: 'Utilities', value: 250, color: '#fb923c' }, // lighter orange
]

const totalSpend = spendingData.reduce((sum, item) => sum + item.value, 0)

const chartConfig = {
  value: {
    label: "Value",
  },
  ...spendingData.reduce((acc, item, index) => {
    acc[item.name.toLowerCase()] = {
      label: item.name,
      color: item.color,
    }
    return acc
  }, {} as Record<string, { label: string; color: string }>),
} satisfies ChartConfig

export function SpendingBreakdown() {
  // Create a single data object with all values for the chart
  const chartData = [spendingData.reduce((acc, item) => {
    acc[item.name.toLowerCase()] = item.value
    return acc
  }, {} as Record<string, number>)]

  const valueFormatter = (number: number) => `$ ${Intl.NumberFormat('us').format(number).toString()}`

  return (
    <div className="flex flex-col items-center gap-6 w-full max-w-md">
      {/* Chart - Semi-circular Radial */}
      <div className="flex justify-center">
        <ChartContainer
          config={chartConfig}
          className="mx-auto aspect-square w-full max-w-[256px]"
        >
          <RadialBarChart
            data={chartData}
            endAngle={180}
            innerRadius={110}
            outerRadius={120}
          >
            <ChartTooltip
              cursor={false}
              content={<ChartTooltipContent hideLabel />}
            />
            <PolarRadiusAxis
              type="number"
              domain={[0, totalSpend]}
              tick={false}
              tickLine={false}
              axisLine={false}
            >
              <Label
                content={({ viewBox }) => {
                  if (viewBox && "cx" in viewBox && "cy" in viewBox) {
                    return (
                      <text x={viewBox.cx} y={viewBox.cy} textAnchor="middle">
                        <tspan
                          x={viewBox.cx}
                          y={(viewBox.cy || 0) - 16}
                          className="fill-foreground text-3xl font-bold"
                        >
                          {valueFormatter(totalSpend)}
                        </tspan>
                        <tspan
                          x={viewBox.cx}
                          y={(viewBox.cy || 0) + 4}
                          className="fill-muted-foreground"
                        >
                          Total spend
                        </tspan>
                      </text>
                    )
                  }
                }}
              />
            </PolarRadiusAxis>
            {spendingData.map((category) => (
              <RadialBar
                key={category.name}
                dataKey={category.name.toLowerCase()}
                stackId="a"
                cornerRadius={5}
                fill={`var(--color-${category.name.toLowerCase()})`}
                className="stroke-transparent stroke-2"
              />
            ))}
          </RadialBarChart>
        </ChartContainer>
      </div>

      {/* Total Spend */}
      <div className="text-center">
        <div className="text-sm text-muted-foreground mb-1">Total spend</div>
        <div className="text-4xl font-bold text-foreground">
          {valueFormatter(totalSpend)}
        </div>
      </div>

      {/* Category Badges */}
      <div className="flex flex-wrap gap-2 justify-center">
        {spendingData.map((category) => (
          <div
            key={category.name}
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border"
            style={{ 
              borderColor: category.color,
              backgroundColor: `${category.color}15`
            }}
          >
            <div
              className="w-2.5 h-2.5 rounded-full"
              style={{ backgroundColor: category.color }}
            />
            <span className="text-sm font-medium text-foreground">{category.name}</span>
            <span className="text-sm font-semibold text-foreground">
              {valueFormatter(category.value)}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

