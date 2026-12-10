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
import "./session-panel.css"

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
    const hasTrend = successful.length >= 3
    const hasAverage = buildSessionHistory(solves).some(
        (point) => point.ao5Ms !== null,
    )

    return (
        <aside
            className="session-panel focus-chrome"
            aria-labelledby="session-panel-title"
        >
            <header className="session-panel-header">
                <h2 id="session-panel-title">history</h2>
                <div className="session-panel-summary">
                    <strong
                        title={`${solves.length} ${solves.length === 1 ? "solve" : "solves"}`}
                    >
                        {solves.length}
                    </strong>
                    <button
                        type="button"
                        disabled={actions.disabled || solves.length === 0}
                        onClick={onClear}
                        aria-label="Clear times"
                        title="Clear times"
                    >
                        <FontAwesomeIcon
                            className="app-icon"
                            icon={faTrashCan}
                            fixedWidth
                            aria-hidden="true"
                        />
                    </button>
                </div>
            </header>

            {solves.length === 0 ? (
                <div className="session-panel-empty">
                    {historyStatus ? (
                        <p role="status">{historyStatus}</p>
                    ) : (
                        <p>your solves will appear here.</p>
                    )}
                </div>
            ) : (
                <>
                    <div
                        className={`session-chart-region${hasTrend ? "" : " is-pending"}`}
                    >
                        {hasTrend ? (
                            <>
                                <div
                                    className="session-chart-legend"
                                    aria-hidden="true"
                                >
                                    <span>
                                        <i className="is-single" />
                                        single
                                    </span>
                                    {hasAverage && (
                                        <span>
                                            <i className="is-average" />
                                            ao5
                                        </span>
                                    )}
                                </div>
                                <div className="session-chart">
                                    <Suspense
                                        fallback={
                                            <div className="session-chart-loading">
                                                loading graph...
                                            </div>
                                        }
                                    >
                                        <SessionChart solves={solves} />
                                    </Suspense>
                                </div>
                            </>
                        ) : (
                            <div className="session-chart-pending">
                                <span>trend</span>
                                <p>
                                    {3 - successful.length} more{" "}
                                    {3 - successful.length === 1
                                        ? "solve"
                                        : "solves"}{" "}
                                    to draw
                                </p>
                            </div>
                        )}
                    </div>

                    <ol className="session-solve-list">
                        {solves.map((solve, index) => {
                            const solveNumber = solves.length - index
                            const isBest = solve.id === bestSolveId
                            const rawTime = formatTime(solve.duration_ms)
                            const result = formatTime(
                                solve.duration_ms,
                                solve.penalty,
                            )
                            return (
                                <li
                                    className={`${index === 0 ? "is-latest " : ""}${isBest ? "is-best " : ""}${openSolveId === solve.id ? "is-actions-visible" : ""}`.trim()}
                                    key={solve.id}
                                >
                                    <button
                                        className="session-solve-summary"
                                        type="button"
                                        onClick={() =>
                                            setOpenSolveId((current) =>
                                                current === solve.id
                                                    ? ""
                                                    : solve.id,
                                            )
                                        }
                                        aria-expanded={openSolveId === solve.id}
                                        aria-controls={`solve-actions-${solve.id}`}
                                        title={`Show actions for solve ${solveNumber}`}
                                    >
                                        <span className="session-solve-number">
                                            #{solveNumber}
                                        </span>
                                        <span className="session-solve-result">
                                            <strong>{result}</strong>
                                            {solve.penalty !== "none" && (
                                                <small>
                                                    {solve.penalty === "plus2"
                                                        ? "+2 · "
                                                        : ""}
                                                    raw {rawTime}
                                                </small>
                                            )}
                                        </span>
                                        <time dateTime={solve.recorded_at}>
                                            {formatSolveDate(solve.recorded_at)}
                                        </time>
                                    </button>
                                    <div
                                        className="session-solve-actions"
                                        role="group"
                                        id={`solve-actions-${solve.id}`}
                                        aria-label={`Actions for solve ${solveNumber}`}
                                    >
                                        <SolveActions
                                            {...actions}
                                            solve={solve}
                                            label={`solve ${solveNumber}`}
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
