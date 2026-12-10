import { faCrown } from "@fortawesome/free-solid-svg-icons"
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome"
import { useMemo, useState } from "react"
import {
    SolveActions,
    type SolveActionsProps,
} from "../../components/solves/solve-actions"
import { personalBestIds } from "../../lib/solves/stats"
import { formatTime } from "../../lib/solves/time"
import type { Solve } from "../../types"
import { formatAccountDate } from "./format"

const PAGE_SIZE = 10

export const RecentSolves = ({
    solves,
    actions,
}: {
    solves: Solve[]
    actions: SolveActionsProps
}) => {
    const [limit, setLimit] = useState(PAGE_SIZE)
    const bestIds = useMemo(() => personalBestIds(solves), [solves])
    return (
        <section
            className="account-recent"
            aria-labelledby="account-recent-title"
        >
            <h2 id="account-recent-title">recent solves</h2>
            {solves.length === 0 ? (
                <p className="account-recent-empty">
                    No solves yet. Your results will appear here after your
                    first solve.
                </p>
            ) : (
                <>
                    <div className="account-recent-scroll">
                        <table className="account-recent-table">
                            <thead>
                                <tr>
                                    <th scope="col">
                                        <span className="sr-only">
                                            personal best
                                        </span>
                                    </th>
                                    <th scope="col">result</th>
                                    <th scope="col">penalty</th>
                                    <th scope="col">scramble</th>
                                    <th scope="col">date</th>
                                    <th scope="col">
                                        <span className="sr-only">actions</span>
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {solves.slice(0, limit).map((solve) => (
                                    <tr key={solve.id}>
                                        <td className="account-recent-pb">
                                            {bestIds.has(solve.id) && (
                                                <FontAwesomeIcon
                                                    icon={faCrown}
                                                    title="personal best"
                                                    aria-label="personal best"
                                                />
                                            )}
                                        </td>
                                        <td className="account-recent-result">
                                            {formatTime(
                                                solve.duration_ms,
                                                solve.penalty,
                                            )}
                                        </td>
                                        <td>
                                            {solve.penalty === "plus2"
                                                ? "+2"
                                                : solve.penalty === "dnf"
                                                  ? "DNF"
                                                  : "—"}
                                        </td>
                                        <td className="account-recent-scramble">
                                            <details>
                                                <summary>view scramble</summary>
                                                <span>{solve.scramble}</span>
                                            </details>
                                        </td>
                                        <td>
                                            <time dateTime={solve.recorded_at}>
                                                {formatAccountDate(
                                                    solve.recorded_at,
                                                )}
                                                <small>
                                                    {new Date(
                                                        solve.recorded_at,
                                                    ).toLocaleTimeString(
                                                        "en-GB",
                                                        {
                                                            hour: "2-digit",
                                                            minute: "2-digit",
                                                        },
                                                    )}
                                                </small>
                                            </time>
                                        </td>
                                        <td className="account-recent-actions">
                                            <div>
                                                <SolveActions
                                                    solve={solve}
                                                    label={`${formatTime(solve.duration_ms)} solve`}
                                                    {...actions}
                                                />
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                    {limit < solves.length && (
                        <button
                            className="account-load-more"
                            type="button"
                            onClick={() => setLimit(limit + PAGE_SIZE)}
                        >
                            load more
                        </button>
                    )}
                </>
            )}
        </section>
    )
}
