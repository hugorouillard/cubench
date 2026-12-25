import { faTrashCan } from "@fortawesome/free-solid-svg-icons"
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome"
import { lazy, Suspense, useState } from "react"
import {
    SolveActions,
    type SolveActionsProps,
} from "../../components/solves/solve-actions"
import { buildSessionHistory, completedDuration } from "../../lib/solves/stats"
import { formatTime } from "../../lib/solves/time"
import type { Solve } from "../../types"

const SessionChart = lazy(() =>
    import("./session-chart").then((module) => ({
        default: module.SessionChart,
    })),
)

type SessionPanelProps = SolveActionsProps & {
    solves: Solve[]
    historyStatus?: string
    onClear: () => void
}

function formatSolveDate(value: string): string {
    const date = new Date(value)
    const today = new Date()
    if (date.toDateString() === today.toDateString()) {
        return date.toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
        })
    }
    return date.toLocaleDateString([], { month: "short", day: "numeric" })
}

export const SessionPanel = ({
    solves,
    historyStatus,
    onClear,
    ...actions
}: SessionPanelProps) => {
    const [openSolveId, setOpenSolveId] = useState("")
    const successful = solves
        .map((solve) => ({ solve, duration: completedDuration(solve) }))
        .filter(
            (item): item is { solve: Solve; duration: number } =>
                item.duration !== null,
        )
    const bestSolveId = successful.length
        ? successful.reduce((best, item) =>
              item.duration < best.duration ? item : best,
          ).solve.id
        : ""
    const remaining = 3 - successful.length
    const hasAverage = buildSessionHistory(solves).some(
        (point) => point.ao5Ms !== null,
    )

    return (
        <aside
            className="flex h-128 min-w-0 flex-col overflow-hidden rounded-xl border border-line bg-surface text-xs text-muted group-has-data-focused:hidden lg:h-[clamp(28rem,100svh-10rem,48rem)]"
            aria-labelledby="session-panel-title"
        >
            <header className="flex items-center gap-2 py-3 pr-3 pl-4">
                <h2 className="mr-auto text-sm" id="session-panel-title">
                    history
                </h2>
                <span
                    title={`${solves.length} ${solves.length === 1 ? "solve" : "solves"}`}
                >
                    {solves.length}
                </span>
                <button
                    className="size-8 rounded enabled:hover:bg-error enabled:hover:text-page"
                    type="button"
                    disabled={actions.disabled || solves.length === 0}
                    onClick={onClear}
                    aria-label="Clear times"
                    title="Clear times"
                >
                    <FontAwesomeIcon icon={faTrashCan} />
                </button>
            </header>
            {solves.length === 0 ? (
                <p className="m-auto p-6 text-center" role="status">
                    {historyStatus ?? "your solves will appear here."}
                </p>
            ) : (
                <>
                    <div className="border-t border-line p-4">
                        {remaining > 0 ? (
                            <div className="flex justify-between">
                                <span className="text-ink">trend</span>
                                <p>
                                    {remaining} more{" "}
                                    {remaining === 1 ? "solve" : "solves"} to
                                    draw
                                </p>
                            </div>
                        ) : (
                            <>
                                <div
                                    className="flex items-center justify-end gap-2"
                                    aria-hidden="true"
                                >
                                    <i className="h-0.5 w-4 bg-accent" /> single
                                    {hasAverage && (
                                        <>
                                            <i className="ml-2 h-0.5 w-4 bg-ink" />{" "}
                                            ao5
                                        </>
                                    )}
                                </div>
                                <div className="relative h-32 sm:h-40">
                                    <Suspense
                                        fallback={
                                            <p
                                                role="status"
                                                className="grid h-full place-items-center"
                                            >
                                                loading graph...
                                            </p>
                                        }
                                    >
                                        <SessionChart solves={solves} />
                                    </Suspense>
                                </div>
                            </>
                        )}
                    </div>
                    <ol className="overflow-y-auto overscroll-contain">
                        {solves.map((solve, index) => {
                            const number = solves.length - index
                            const expanded = openSolveId === solve.id
                            return (
                                <li
                                    key={solve.id}
                                    className="group/solve relative border-t border-l-2 border-t-line border-l-transparent first:border-l-accent first:bg-accent/5 hover:bg-page"
                                >
                                    <button
                                        className="flex w-full items-center gap-2 px-4 py-3 text-left focus-visible:-outline-offset-2"
                                        type="button"
                                        onClick={() =>
                                            setOpenSolveId(
                                                expanded ? "" : solve.id,
                                            )
                                        }
                                        aria-expanded={expanded}
                                        aria-controls={`solve-actions-${solve.id}`}
                                        title={`Show actions for solve ${number}`}
                                    >
                                        <span className="min-w-8">
                                            #{number}
                                        </span>
                                        <span className="flex-1">
                                            <span
                                                className={
                                                    solve.id === bestSolveId
                                                        ? "text-base text-accent"
                                                        : "text-base text-ink"
                                                }
                                            >
                                                {formatTime(
                                                    solve.duration_ms,
                                                    solve.penalty,
                                                )}
                                            </span>
                                            {solve.penalty !== "none" && (
                                                <span className="block">
                                                    {solve.penalty ===
                                                        "plus2" && "+2 · "}
                                                    raw{" "}
                                                    {formatTime(
                                                        solve.duration_ms,
                                                    )}
                                                </span>
                                            )}
                                        </span>
                                        <time
                                            className="w-24 text-right group-hover/solve:opacity-0 group-focus-within/solve:opacity-0 group-has-aria-expanded/solve:opacity-0"
                                            dateTime={solve.recorded_at}
                                        >
                                            {formatSolveDate(solve.recorded_at)}
                                        </time>
                                    </button>
                                    <div
                                        className="invisible absolute inset-y-0 right-2 flex items-center gap-1 group-hover/solve:visible group-focus-within/solve:visible group-has-aria-expanded/solve:visible"
                                        role="group"
                                        id={`solve-actions-${solve.id}`}
                                        aria-label={`Actions for solve ${number}`}
                                    >
                                        <SolveActions
                                            {...actions}
                                            solve={solve}
                                            label={`solve ${number}`}
                                        />
                                    </div>
                                </li>
                            )
                        })}
                    </ol>
                </>
            )}
        </aside>
    )
}
