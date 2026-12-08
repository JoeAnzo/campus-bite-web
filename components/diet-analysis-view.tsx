'use client'

import {
  Bar,
  BarChart,
  CartesianGrid,
  XAxis,
  YAxis,
} from 'recharts'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@/components/ui/chart'
import { HealthChatCard } from './health-chat'

const macroMetrics = [
  {
    label: 'Calories',
    value: '2,150',
    detail: '2,400 kcal',
    percent: (2150 / 2400) * 100,
    color: 'var(--foreground)',
    accessibleLabel: 'Calories: 2,150 of 2,400 kilocalories',
  },
  {
    label: 'Protein',
    value: '88%',
    detail: '88g',
    percent: 88,
    color: 'var(--primary)',
    accessibleLabel: 'Protein: 88 grams, 88 percent',
  },
  {
    label: 'Carbs',
    value: '260g',
    detail: 'Daily total',
    percent: 87,
    color: 'var(--primary)',
    accessibleLabel: 'Carbohydrates: 260 grams',
  },
  {
    label: 'Fats',
    value: '65%',
    detail: '65g',
    percent: 65,
    color: 'var(--highlight)',
    accessibleLabel: 'Fat: 65 grams, 65 percent',
  },
]

const consistencyData = [
  { day: 'Su', spend: 68, calories: 76 },
  { day: 'M', spend: 78, calories: 70 },
  { day: 'Tu', spend: 84, calories: 82 },
  { day: 'We', spend: 63, calories: 61 },
  { day: 'Th', spend: 73, calories: 88 },
  { day: 'Fr', spend: 70, calories: 82 },
  { day: 'Sa', spend: 66, calories: 77 },
]

const consistencyConfig = {
  spend: { label: 'Spend', color: 'var(--chart-1)' },
  calories: { label: 'Calories', color: 'var(--chart-2)' },
} satisfies ChartConfig

function AnalysisHeader() {
  return (
    <header className="analysis-header">
      <h1>Diet Analysis</h1>
    </header>
  )
}

function MacroRing({
  label,
  value,
  detail,
  percent,
  color,
  accessibleLabel,
}: (typeof macroMetrics)[number]) {
  const radius = 26
  const circumference = 2 * Math.PI * radius
  const strokeOffset = circumference * (1 - percent / 100)

  return (
    <div className="macro-metric">
      <div className="macro-ring" role="img" aria-label={accessibleLabel}>
        <svg viewBox="0 0 64 64" aria-hidden="true">
          <circle className="macro-ring-track" cx="32" cy="32" r={radius} />
          <circle
            className="macro-ring-progress"
            cx="32"
            cy="32"
            r={radius}
            stroke={color}
            strokeDasharray={circumference}
            strokeDashoffset={strokeOffset}
          />
          <text x="32" y="35.5" textAnchor="middle" className="macro-ring-value">
            {value}
          </text>
        </svg>
      </div>
      <span className="macro-label">{label}</span>
      <span className="macro-detail">{detail}</span>
    </div>
  )
}

function GoalAlignmentCard() {
  return (
    <Card className="analysis-card analysis-goal-card" role="region" aria-labelledby="goal-alignment-title">
      <CardHeader className="analysis-card-header">
        <CardTitle id="goal-alignment-title" role="heading" aria-level={2} className="analysis-card-title">
          Goal Alignment
        </CardTitle>
      </CardHeader>
      <CardContent className="analysis-card-content analysis-goal-content">
        <p>
          <span>Goal: Gain Weight</span>
          <span className="analysis-goal-separator" aria-hidden="true">•</span>
          <span className="analysis-goal-status"><span aria-hidden="true" />On Track</span>
        </p>
      </CardContent>
    </Card>
  )
}

function MacroProgressCard() {
  return (
    <Card className="analysis-card analysis-macro-card" role="region" aria-labelledby="macro-progress-title">
      <CardHeader className="analysis-card-header analysis-macro-header">
        <CardTitle id="macro-progress-title" role="heading" aria-level={2} className="analysis-card-title">
          Macro Progress
        </CardTitle>
      </CardHeader>
      <CardContent className="analysis-card-content analysis-macro-content">
        {macroMetrics.map((metric) => <MacroRing key={metric.label} {...metric} />)}
      </CardContent>
    </Card>
  )
}

function ConsistencyChartCard() {
  return (
    <Card className="analysis-card analysis-chart-card" role="region" aria-labelledby="consistency-chart-title">
      <CardHeader className="analysis-card-header analysis-chart-header">
        <CardTitle id="consistency-chart-title" role="heading" aria-level={2} className="analysis-card-title">
          Daily Spend vs Calorie Target
        </CardTitle>
        <div className="analysis-chart-legend" aria-label="Chart legend">
          <span><i className="analysis-legend-spend" />Spend</span>
          <span><i className="analysis-legend-calories" />Calories</span>
        </div>
      </CardHeader>
      <CardContent className="analysis-card-content analysis-chart-content">
        <ChartContainer
          className="analysis-chart-plot"
          config={consistencyConfig}
          role="img"
          aria-label="Grouped bar chart of daily spending and calorie goal progress as percentages, Sunday through Saturday"
        >
          <BarChart
            accessibilityLayer
            data={consistencyData}
            margin={{ top: 4, right: 2, left: -18, bottom: 0 }}
            barCategoryGap="24%"
            barGap={3}
          >
            <CartesianGrid vertical={false} stroke="var(--border)" />
            <XAxis
              dataKey="day"
              tickLine={false}
              axisLine={false}
              tickMargin={5}
              interval={0}
            />
            <YAxis
              domain={[0, 100]}
              ticks={[0, 50, 100]}
              tickLine={false}
              axisLine={false}
              tickMargin={4}
              width={24}
            />
            <ChartTooltip
              cursor={false}
              content={
                <ChartTooltipContent
                  formatter={(value, name) => (
                    <span>{name === 'spend' ? 'Spend' : 'Calories'}: {value}%</span>
                  )}
                />
              }
            />
            <Bar dataKey="spend" fill="var(--color-spend)" radius={[3, 3, 0, 0]} isAnimationActive={false} />
            <Bar dataKey="calories" fill="var(--color-calories)" radius={[3, 3, 0, 0]} isAnimationActive={false} />
          </BarChart>
        </ChartContainer>
        <p className="sr-only">Values compare daily spending against its budget and calorie intake against its goal.</p>
      </CardContent>
    </Card>
  )
}



export function DietAnalysisView() {
  return (
    <>
      <AnalysisHeader />
      <main className="screen-content analysis-screen" aria-label="Diet analysis">
        <GoalAlignmentCard />
        <HealthChatCard />
        <MacroProgressCard />
        <ConsistencyChartCard />
      </main>
    </>
  )
}
