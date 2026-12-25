import { useMemo, useState } from "react"
import type { ActivitySummary, SolveCountByDay } from "./activity"
import {
    type ActivityRange,
    activityLevel,
    activityThresholds,
    buildActivityCalendar,
} from "./activity-calendar"
import { formatAccountDate } from "./format"
import { localDate } from "./local-calendar"

const levels = [
    "bg-page",
    "bg-accent/25",
    "bg-accent/50",
    "bg-accent/75",
    "bg-accent",
]

function solveCount(count: number): string {
    return `${count} ${count === 1 ? "solve" : "solves"}`
}

function scrollToLatest(viewport: HTMLDivElement | null) {
    if (viewport)
        viewport.scrollLeft = viewport.scrollWidth - viewport.clientWidth
}

export const DailyActivityChart = ({
    activity,
    firstYear,
    today,
    summary,
}: {
    activity: SolveCountByDay
    firstYear: number
    today: string
    summary: ActivitySummary
}) => {
    const [range, setRange] = useState<ActivityRange>({ kind: "rolling" })
    const currentYear = localDate(today).getFullYear()
    // Keep a selected historical year available if its last solve is deleted.
    const earliestYear = Math.min(
        firstYear,
        range.kind === "year" ? range.year : currentYear,
    )
    const years = Array.from(
        { length: currentYear - earliestYear + 1 },
        (_, index) => currentYear - index,
    )
    const { weeks, cells, months, totalAttempts } = useMemo(
        () => buildActivityCalendar(activity, range, today),
        [activity, range, today],
    )
    const days = cells.filter((cell) => cell.inRange)
    const thresholds = activityThresholds(days.map((cell) => cell.count))
    const rangeValue = range.kind === "rolling" ? "current" : String(range.year)
    const period = range.kind === "rolling" ? "the last 12 months" : range.year

    return (
        <section
            className="rounded-lg bg-surface p-4 text-sm text-muted"
            aria-labelledby="activity-title"
        >
            <h2 id="activity-title" className="sr-only">
                Activity
            </h2>
            <div className="mx-auto max-w-7xl">
                <div className="flex flex-wrap items-center gap-4">
                    <select
                        className="rounded-lg bg-page p-2 sm:w-56"
                        aria-label="Activity range"
                        value={rangeValue}
                        onChange={(event) => {
                            const value = event.target.value
                            if (value === "current")
                                setRange({ kind: "rolling" })
                            else if (years.includes(Number(value)))
                                setRange({ kind: "year", year: Number(value) })
                        }}
                    >
                        <option value="current">last 12 months</option>
                        {years.map((year) => (
                            <option key={year} value={year}>
                                {year}
                            </option>
                        ))}
                    </select>
                    <span>{solveCount(totalAttempts)}</span>
                    <div
                        className="ml-auto flex items-center gap-1 text-xs *:size-4 *:rounded"
                        aria-hidden="true"
                    >
                        less
                        {levels.map((color) => (
                            <i key={color} className={color} />
                        ))}
                        more
                    </div>
                </div>
                <div
                    key={rangeValue}
                    ref={scrollToLatest}
                    className="mt-4 grid gap-x-1 gap-y-3 overflow-x-auto text-xs"
                    style={{
                        gridTemplateColumns: `2.5rem repeat(${weeks.length}, minmax(0.75rem, 1.25rem))`,
                    }}
                    // biome-ignore lint/a11y/noNoninteractiveTabindex: Arrow keys scroll the year on narrow screens.
                    tabIndex={0}
                    role="img"
                    aria-label={`${solveCount(totalAttempts)} in ${period}. ${summary.totalActiveDays} lifetime active days, ${summary.currentStreak} day current streak, and ${summary.longestStreak} day longest streak.`}
                >
                    <div className="sticky left-0 grid grid-rows-7 items-center gap-1 bg-surface leading-none">
                        <span className="row-start-2">mon</span>
                        <span className="row-start-4">wed</span>
                        <span className="row-start-6">fri</span>
                    </div>
                    <div className="col-start-2 -col-end-1 grid grid-flow-col grid-cols-subgrid grid-rows-7 gap-1 *:aspect-square *:rounded">
                        {cells.map(({ key, count, date, inRange }) => {
                            const level = activityLevel(count, thresholds)
                            return (
                                <i
                                    key={key}
                                    className={
                                        inRange ? levels[level] : "invisible"
                                    }
                                    title={`${formatAccountDate(date)}: ${solveCount(count)}`}
                                />
                            )
                        })}
                    </div>
                    <div className="col-start-2 -col-end-1 grid grid-cols-subgrid">
                        {months.map(({ key, label }, index) => (
                            <span key={key}>
                                {!months[index + 1]?.label && label}
                            </span>
                        ))}
                    </div>
                </div>
            </div>
        </section>
    )
}
