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
        <section className="text-muted" aria-labelledby="account-recent-title">
            <h2 className="mb-4" id="account-recent-title">
                recent solves
            </h2>
            {solves.length === 0 ? (
                <p className="py-12 text-center text-sm">
                    No solves yet. Your results will appear here after your
                    first solve.
                </p>
            ) : (
                <>
                    <div className="relative overflow-x-auto">
                        <table className="w-full text-left text-sm whitespace-nowrap">
                            <thead>
                                <tr className="*:px-2 *:py-3 *:font-normal">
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
                                    <tr
                                        key={solve.id}
                                        className="border-t border-surface hover:bg-surface *:px-2 *:py-3"
                                    >
                                        <td className="w-8 text-accent">
                                            {bestIds.has(solve.id) && (
                                                <FontAwesomeIcon
                                                    icon={faCrown}
                                                    title="personal best"
                                                    aria-label="personal best"
                                                />
                                            )}
                                        </td>
                                        <td className="text-lg text-ink">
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
                                        <td>
                                            <details className="open:min-w-48">
                                                <summary className="w-fit hover:text-ink">
                                                    view scramble
                                                </summary>
                                                <p className="mt-2 max-w-xs whitespace-normal text-ink">
                                                    {solve.scramble}
                                                </p>
                                            </details>
                                        </td>
                                        <td>
                                            <time dateTime={solve.recorded_at}>
                                                {formatAccountDate(
                                                    solve.recorded_at,
                                                )}
                                                <small className="block text-xs">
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
                                        <td>
                                            <div className="flex justify-end gap-1">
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
                            className="mt-4 w-full rounded-lg bg-surface p-3 text-sm hover:bg-ink hover:text-page"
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
