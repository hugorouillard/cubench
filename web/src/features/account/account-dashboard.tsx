import { lazy, Suspense, useMemo, useState } from "react"
import type { SolveActionsProps } from "../../components/solves/solve-actions"
import { lifetimeSolveSummary } from "../../lib/solves/stats"
import type { AccountDetails, Solve } from "../../types"
import { AccountEditor } from "./account-editor"
import { AccountSummary } from "./account-summary"
import { countSolvesByDay, summarizeActivity } from "./activity"
import { DailyActivityChart } from "./daily-activity-chart"
import { localDateKey } from "./local-calendar"
import { PersonalBests } from "./personal-bests"
import { RecentSolves } from "./recent-solves"

const AccountProgression = lazy(() =>
    import("./progression-chart").then((module) => ({
        default: module.AccountProgression,
    })),
)

type AccountDashboardProps = {
    uid: string
    account: AccountDetails
    solves: Solve[]
    actions: SolveActionsProps
    onAccountChange: (updated: AccountDetails) => void
}

export const AccountDashboard = ({
    uid,
    account,
    solves,
    actions,
    onAccountChange,
}: AccountDashboardProps) => {
    const [editing, setEditing] = useState(false)
    const today = localDateKey(new Date())
    const counts = useMemo(() => countSolvesByDay(solves), [solves])
    const activity = summarizeActivity(counts, today)
    const records = useMemo(() => lifetimeSolveSummary(solves), [solves])
    const firstYear = Math.min(
        new Date(account.created_at).getFullYear(),
        new Date(records.earliestSolveAt ?? account.created_at).getFullYear(),
    )
    return (
        <>
            <AccountSummary
                account={account}
                lifetime={{ ...records, ...activity }}
                onEdit={() => setEditing(true)}
            />
            <PersonalBests
                single={records.bestSingle}
                ao5={records.bestAo5}
                ao12={records.bestAo12}
                ao50={records.bestAo50}
            />
            <DailyActivityChart
                activity={counts}
                summary={activity}
                firstYear={firstYear}
                today={today}
            />
            <Suspense
                fallback={
                    <p
                        className="grid h-96 place-items-center text-muted"
                        role="status"
                    >
                        loading progression...
                    </p>
                }
            >
                <AccountProgression solves={solves} />
            </Suspense>
            <RecentSolves solves={solves} actions={actions} />
            {editing && (
                <AccountEditor
                    uid={uid}
                    account={account}
                    onSaved={onAccountChange}
                    onClose={() => setEditing(false)}
                />
            )}
        </>
    )
}
