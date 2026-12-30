'use client'

import { useEffect, useMemo, useState } from 'react'
import { BrandMark } from './brand-mark'
import { DietAnalysisView } from './diet-analysis-view'
import { HomeSlides } from './home-slides'
import { KitchenMarketView } from './market-view'
import { ProfileView } from './profile-view'
import { getProfile, getApiErrorMessage, patchProfile, type ProfileData } from '@/lib/django-api'
import {
  CalendarDays,
  HeartPulse,
  ChevronDown,
  ClipboardList,
  Clock3,
  Moon,
  ShoppingBasket,
  Sparkles,
  Sun,
  Sunrise,
  UserRound,
  Utensils,
  Wallet,
} from 'lucide-react'

type Meal = {
  name: string
  price: number
  calories: number
  protein: number
}

type MealSlot = {
  label: string
  meals: Meal[]
  icon: typeof Sunrise
}

const mealSlots: MealSlot[] = [
  {
    label: 'Breakfast',
    icon: Sunrise,
    meals: [
      { name: 'Chapati & Eggs Omelette', price: 2500, calories: 620, protein: 24 },
      { name: 'Rolex & Fresh Tomato', price: 2000, calories: 560, protein: 19 },
      { name: 'Sweet Potato & Groundnuts', price: 1800, calories: 590, protein: 17 },
    ],
  },
  {
    label: 'Lunch',
    icon: Sun,
    meals: [
      { name: 'Posho, Beans & Avocado', price: 3500, calories: 850, protein: 28 },
      { name: 'Matooke & Groundnut Sauce', price: 4000, calories: 920, protein: 21 },
      { name: 'Rice, Peas & Greens', price: 3000, calories: 760, protein: 24 },
    ],
  },
  {
    label: 'Supper',
    icon: Moon,
    meals: [
      { name: 'Rice & Groundnut Stew', price: 3000, calories: 780, protein: 22 },
      { name: 'Cassava & Bean Stew', price: 2800, calories: 710, protein: 20 },
      { name: 'Sweet Potato & Beef Stew', price: 4200, calories: 840, protein: 31 },
    ],
  },
]

type MealPlanChoice = 'breakfast' | 'lunch' | 'supper' | 'breakfast-lunch' | 'lunch-supper' | 'breakfast-supper' | 'all'

type MealPlanOption = {
  value: MealPlanChoice
  label: string
  slotIndexes: number[]
}

const mealPlanGroups: { label: string; options: MealPlanOption[] }[] = [
  {
    label: '1 meal',
    options: [
      { value: 'breakfast', label: 'Breakfast only', slotIndexes: [0] },
      { value: 'lunch', label: 'Lunch only', slotIndexes: [1] },
      { value: 'supper', label: 'Supper only', slotIndexes: [2] },
    ],
  },
  {
    label: '2 meals',
    options: [
      { value: 'breakfast-lunch', label: 'Breakfast and lunch', slotIndexes: [0, 1] },
      { value: 'lunch-supper', label: 'Lunch and supper', slotIndexes: [1, 2] },
      { value: 'breakfast-supper', label: 'Breakfast and supper', slotIndexes: [0, 2] },
    ],
  },
  {
    label: '3 meals',
    options: [{ value: 'all', label: 'All meals', slotIndexes: [0, 1, 2] }],
  },
]

const mealPlanOptions = mealPlanGroups.flatMap((group) => group.options)

const tabs = [
  { label: 'Plan', icon: ClipboardList },
  { label: 'Market', icon: ShoppingBasket },
  { label: 'Analysis', icon: HeartPulse },
  { label: 'Profile', icon: UserRound },
] as const

type TabName = (typeof tabs)[number]['label']

function formatMonthKey(date: Date) {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`
}

function BrandLockup() {
  return (
    <>
      <span className="brand-mark-frame">
        <BrandMark className="brand-mark-image" />
      </span>
      <span className="brand-wordmark" aria-hidden="true">
        <span className="brand-name">Campus</span>
        <span className="brand-name brand-name-accent">Bite</span>
        <span className="brand-tagline">
          <span>keeping you healthy</span>
          <span>on your budget</span>
        </span>
        <span className="brand-tagline-mobile">Healthy on a budget</span>
      </span>
    </>
  )
}

function Header({ selectedDate, onDateChange }: { selectedDate: Date; onDateChange: (date: Date) => void }) {
  const selectedMonth = formatMonthKey(selectedDate)
  const monthOptions = Array.from({ length: 25 }, (_, index) => {
    const monthDate = new Date(Date.UTC(selectedDate.getUTCFullYear(), selectedDate.getUTCMonth() + index - 12, 1))
    return {
      value: formatMonthKey(monthDate),
      label: monthDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' }),
    }
  })

  function updateMonth(monthKey: string) {
    const [year, month] = monthKey.split('-').map(Number)
    const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate()
    const day = Math.min(selectedDate.getUTCDate(), lastDay)
    onDateChange(new Date(Date.UTC(year, month - 1, day)))
  }

  return (
    <header className="app-header">
      <a className="brand" href="#plan" aria-label="Campus Bite home">
        <BrandLockup />
      </a>
      <label className="date-pill" htmlFor="plan-month">
        <CalendarDays size={15} strokeWidth={1.9} aria-hidden="true" />
        <select
          id="plan-month"
          className="date-month-select"
          value={selectedMonth}
          aria-label="Choose calendar month"
          onChange={(event) => updateMonth(event.target.value)}
        >
          {monthOptions.map((month) => (
            <option key={month.value} value={month.value}>{month.label}</option>
          ))}
        </select>
        <ChevronDown size={14} aria-hidden="true" />
      </label>
    </header>
  )
}

function getWeekDates(selectedDate: Date) {
  const sunday = new Date(Date.UTC(
    selectedDate.getUTCFullYear(),
    selectedDate.getUTCMonth(),
    selectedDate.getUTCDate() - selectedDate.getUTCDay(),
  ))

  return Array.from({ length: 7 }, (_, index) => (
    new Date(Date.UTC(sunday.getUTCFullYear(), sunday.getUTCMonth(), sunday.getUTCDate() + index))
  ))
}

function WeekCalendar({ selectedDate, onDateChange }: { selectedDate: Date; onDateChange: (date: Date) => void }) {
  const selectedDay = selectedDate.toISOString().slice(0, 10)

  return (
    <section className="week-calendar" aria-label="Calendar week">
      <div className="week-strip" role="group" aria-label="Choose a day">
        {getWeekDates(selectedDate).map((day) => {
          const dayKey = day.toISOString().slice(0, 10)
          const isSelected = dayKey === selectedDay
          const accessibleDate = day.toLocaleDateString('en-US', {
            weekday: 'long',
            month: 'long',
            day: 'numeric',
            year: 'numeric',
            timeZone: 'UTC',
          })

          return (
            <button
              key={dayKey}
              className={`week-day${isSelected ? ' is-selected' : ''}`}
              type="button"
              aria-label={accessibleDate}
              aria-pressed={isSelected}
              onClick={() => onDateChange(day)}
            >
              <span className="week-day-label">{day.toLocaleDateString('en-US', { weekday: 'narrow', timeZone: 'UTC' })}</span>
              <span className="week-day-number">{day.getUTCDate()}</span>
            </button>
          )
        })}
      </div>
    </section>
  )
}

type BudgetPeriod = 'daily' | 'weekly' | 'monthly'

function BudgetCard({
  amount,
  onAmountChange,
  onAmountSave,
  period,
  onPeriodChange,
}: {
  amount: string
  onAmountChange: (amount: string) => void
  onAmountSave: (amount: string) => Promise<void>
  period: BudgetPeriod
  onPeriodChange: (period: BudgetPeriod) => void
}) {
  const spent = 9000
  const budgetLimit = Number(amount.replace(/\D/g, '')) || 0
  const usedPercentage = budgetLimit > 0 ? Math.round((spent / budgetLimit) * 100) : 0
  const progressMaximum = Math.max(budgetLimit, 1)
  const progressValue = budgetLimit > 0 ? Math.min(spent, budgetLimit) : 0
  const periodLabel = `${period[0].toUpperCase()}${period.slice(1)}`

  return (
    <section className="budget-card" aria-label={`${periodLabel} budget and nutrition goal`}>
      <div className="budget-heading">
        <label className="sr-only" htmlFor="budget-period">Budget period</label>
        <select
          id="budget-period"
          className="budget-period-select"
          value={period}
          onChange={(event) => onPeriodChange(event.target.value as BudgetPeriod)}
        >
          <option value="daily">DAILY BUDGET</option>
          <option value="weekly">WEEKLY BUDGET</option>
          <option value="monthly">MONTHLY BUDGET</option>
        </select>
        <Wallet size={17} className="budget-icon" aria-hidden="true" />
      </div>
      <div className="budget-total">
        <label className="sr-only" htmlFor="budget-amount">{periodLabel} food budget in UGX</label>
        <input
          id="budget-amount"
          className="budget-amount-input"
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          value={amount}
          onChange={(event) => onAmountChange(event.target.value.replace(/\D/g, ''))}
          onBlur={() => {
            const numericAmount = amount.replace(/\D/g, '')
            onAmountChange(numericAmount ? (Number(numericAmount) || 0).toLocaleString('en-US') : '')
            if (numericAmount) void onAmountSave(numericAmount)
          }}
        />
        <span>UGX</span>
      </div>
      <div
        className="budget-progress"
        role="progressbar"
        aria-label={`${periodLabel} budget spent`}
        aria-valuenow={progressValue}
        aria-valuemin={0}
        aria-valuemax={progressMaximum}
      >
        <span style={{ width: `${Math.min(usedPercentage, 100)}%` }} />
      </div>
      <div className="budget-footer">
        <span className="goal-badge"><Sparkles size={13} /> Goal: Gain Weight <span className="badge-dot">•</span> 2,400 kcal</span>
        <span className="budget-percent">{usedPercentage}% used</span>
      </div>
    </section>
  )
}

function MealCard({ slot, meal, index }: { slot: MealSlot; meal: Meal; index: number }) {
  const MealIcon = slot.icon
  return (
    <article className="meal-card">
      <div className="meal-content">
        <div className="meal-topline">
          <span className="meal-label" data-meal-type={slot.label === 'Supper' ? 'dinner' : slot.label.toLowerCase()}><MealIcon size={14} strokeWidth={1.8} /> {slot.label}</span>
          {index > 0 && <span className="swap-label">Swapped</span>}
        </div>
        <h3>{meal.name}</h3>
        <p className="meal-price">{meal.price.toLocaleString('en-US')} <span>UGX</span></p>
        <p className="meal-nutrition">{meal.calories} kcal <span>·</span> {meal.protein}g protein</p>
      </div>
    </article>
  )
}

function BottomNavigation({ activeTab, onChange }: { activeTab: TabName; onChange: (tab: TabName) => void }) {
  return (
    <nav className="bottom-nav" aria-label="Main navigation">
      <a className="sidebar-brand brand" href="#plan" aria-label="Campus Bite home">
        <BrandLockup />
      </a>
      <span className="sidebar-section-label">YOUR SPACE</span>
      {tabs.map(({ label, icon: Icon }) => {
        const active = activeTab === label
        return (
          <button
            key={label}
            className={`nav-item${active ? ' active' : ''}`}
            type="button"
            aria-current={active ? 'page' : undefined}
            onClick={() => onChange(label)}
          >
            <span className="nav-icon-wrap"><Icon size={20} strokeWidth={active ? 2.2 : 1.75} /></span>
            <span>{label}</span>
          </button>
        )
      })}
    </nav>
  )
}

export function HostelBiteApp() {
  const [activeTab, setActiveTab] = useState<TabName>('Plan')
  const [selectedDate, setSelectedDate] = useState(() => {
    const now = new Date()
    return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()))
  })
  const [mealIndexes, setMealIndexes] = useState([0, 0, 0])
  const [mealPlanChoice, setMealPlanChoice] = useState<MealPlanChoice>('all')
  const [budgetAmount, setBudgetAmount] = useState('35,000')
  const [budgetPeriod, setBudgetPeriod] = useState<BudgetPeriod>('weekly')
  const [profile, setProfile] = useState<ProfileData | null>(null)
  const [notice, setNotice] = useState('')

  useEffect(() => {
    let active = true
    getProfile()
      .then((loadedProfile) => {
        if (!active) return
        setProfile(loadedProfile)
        setBudgetAmount(loadedProfile.budget_price.toLocaleString('en-US'))
        setBudgetPeriod(loadedProfile.budget_period)
      })
      .catch(() => undefined)
    return () => { active = false }
  }, [])

  async function saveProfilePatch(patch: Partial<Pick<
    ProfileData,
    'diet_goal' | 'budget_period' | 'budget_price' | 'allergies' | 'favorite_foods'
  >>) {
    const previousProfile = profile
    if (!previousProfile) throw new Error('Your profile is still loading.')
    setProfile({ ...previousProfile, ...patch })
    try {
      const savedProfile = await patchProfile(patch)
      setProfile(savedProfile)
      setBudgetAmount(savedProfile.budget_price.toLocaleString('en-US'))
      setBudgetPeriod(savedProfile.budget_period)
    } catch (error) {
      setProfile(previousProfile)
      throw new Error(getApiErrorMessage(error, 'Could not save your profile preferences.'))
    }
  }

  async function saveBudgetAmount(amount: string) {
    const numericAmount = Number(amount.replace(/\D/g, ''))
    if (!Number.isSafeInteger(numericAmount) || numericAmount < 0) return
    try {
      await saveProfilePatch({ budget_price: numericAmount })
    } catch (error) {
      setNotice(getApiErrorMessage(error, 'Could not save the budget.'))
    }
  }

  async function saveBudgetPeriod(period: BudgetPeriod) {
    try {
      await saveProfilePatch({ budget_period: period })
    } catch (error) {
      setNotice(getApiErrorMessage(error, 'Could not save the budget period.'))
    }
  }

  function applyProfileUpdate(updatedProfile: ProfileData) {
    setProfile(updatedProfile)
    setBudgetAmount(updatedProfile.budget_price.toLocaleString('en-US'))
    setBudgetPeriod(updatedProfile.budget_period)
  }

  const selectedMealPlan = mealPlanOptions.find((option) => option.value === mealPlanChoice) ?? mealPlanOptions[mealPlanOptions.length - 1]
  const currentMeals = useMemo(
    () => mealSlots.map((slot, index) => slot.meals[mealIndexes[index]]),
    [mealIndexes],
  )
  const isSelectedDateToday = selectedDate.toISOString().slice(0, 10) === new Date().toISOString().slice(0, 10)
  const selectedWeekday = selectedDate.toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' })
  const mealsHeading = isSelectedDateToday ? "Today's meals" : `${selectedWeekday}'s meals`

  function generatePlan() {
    const selectedSlots = new Set(selectedMealPlan.slotIndexes)
    setMealIndexes((current) => current.map((value, index) => (
      selectedSlots.has(index) ? (value + 1) % mealSlots[index].meals.length : value
    )))
    setNotice(`A fresh ${selectedMealPlan.slotIndexes.length}-meal plan is ready`)
  }

  return (
    <div className="mobile-canvas">
      <div className="app-shell">
        <div
          className="profile-underlay"
          hidden={activeTab !== 'Profile'}
          aria-hidden={activeTab !== 'Profile'}
          inert={activeTab !== 'Profile'}
        >
          <ProfileView
            profile={profile}
            onProfileUpdated={applyProfileUpdate}
            onProfilePatch={saveProfilePatch}
            budgetAmount={budgetAmount}
            onBudgetAmountChange={setBudgetAmount}
            onBudgetAmountSave={saveBudgetAmount}
            budgetPeriod={budgetPeriod}
            onBudgetPeriodChange={(period) => { void saveBudgetPeriod(period) }}
          />
        </div>
        <div className="market-underlay" hidden={activeTab !== 'Market'}>
          <KitchenMarketView />
        </div>
        {activeTab === 'Analysis' ? <DietAnalysisView /> : activeTab === 'Profile' ? null : activeTab === 'Market' ? null : (
          <>
            <Header selectedDate={selectedDate} onDateChange={setSelectedDate} />
            <main className="screen-content plan-screen">
              <div className="page-intro">
                <div>
                  <h1>Your meal plan</h1>
                </div>
                <div className="plan-day-mark"><Clock3 size={15} /> {selectedMealPlan.slotIndexes.length} {selectedMealPlan.slotIndexes.length === 1 ? 'meal' : 'meals'}</div>
              </div>
              <WeekCalendar selectedDate={selectedDate} onDateChange={setSelectedDate} />
              <BudgetCard
                amount={budgetAmount}
                onAmountChange={setBudgetAmount}
                onAmountSave={saveBudgetAmount}
                period={budgetPeriod}
                onPeriodChange={(period) => { void saveBudgetPeriod(period) }}
              />
              <HomeSlides />
              <section className="meals-section" aria-label={mealsHeading}>
                <div className="section-heading">
                  <h2>{mealsHeading}</h2>
                  <label className="meal-plan-select-wrap">
                    <span className="sr-only">Choose which meals to include, from one to three</span>
                    <select
                      className="meal-plan-select"
                      value={mealPlanChoice}
                      aria-label="Choose which meals to include, from one to three"
                      onChange={(event) => setMealPlanChoice(event.target.value as MealPlanChoice)}
                    >
                      {mealPlanGroups.map((group) => (
                        <optgroup key={group.label} label={group.label}>
                          {group.options.map((option) => (
                            <option key={option.value} value={option.value}>{option.label}</option>
                          ))}
                        </optgroup>
                      ))}
                    </select>
                    <ChevronDown size={14} aria-hidden="true" />
                  </label>
                </div>
                <div className="meal-list">
                  {selectedMealPlan.slotIndexes.map((index) => (
                    <MealCard
                      key={mealSlots[index].label}
                      slot={mealSlots[index]}
                      meal={currentMeals[index]}
                      index={mealIndexes[index]}
                    />
                  ))}
                </div>
              </section>
            </main>

            <div className="action-area">
              <button className="generate-button" type="button" onClick={generatePlan}>
                <Utensils size={17} /> Generate Meal Plan
              </button>
              <p className="plan-footnote">Fresh ideas, same student-friendly budget.</p>
            </div>
          </>
        )}

        <BottomNavigation
          activeTab={activeTab}
          onChange={(tab) => setActiveTab(tab)}
        />
        <div className="safe-area-spacer" aria-hidden="true" />
        <p className="sr-only" aria-live="polite">{notice}</p>
      </div>
    </div>
  )
}
