import type { DatedSolveRecord } from "../../lib/solves/stats"
import { formatTime } from "../../lib/solves/time"
import { formatAccountDate } from "./format"

type Best = {
    label: string
    value: number | null
    achievedAt?: string
    context?: string
}

export const PersonalBests = ({
    single,
    ao5,
    ao12,
    ao50,
}: {
    single: DatedSolveRecord | null
    ao5: DatedSolveRecord | null
    ao12: DatedSolveRecord | null
    ao50: number | null
}) => {
    const bests: Best[] = [
        {
            label: "single",
            value: single?.durationMs ?? null,
            achievedAt: single?.achievedAt,
        },
        {
            label: "ao5",
            value: ao5?.durationMs ?? null,
            achievedAt: ao5?.achievedAt,
        },
        {
            label: "ao12",
            value: ao12?.durationMs ?? null,
            achievedAt: ao12?.achievedAt,
        },
        { label: "ao50", value: ao50, context: "50 attempts" },
    ]

    return (
        <section
            className="grid grid-cols-2 gap-5 rounded-lg bg-surface p-5 text-center text-xs text-muted md:grid-cols-4"
            aria-labelledby="account-bests-title"
        >
            <h2 id="account-bests-title" className="sr-only">
                Personal bests
            </h2>
            {bests.map(({ label, value, achievedAt, context }) => (
                <div className="grid gap-1" key={label}>
                    <span>{label}</span>
                    <span className="text-2xl text-ink md:text-3xl lg:text-4xl">
                        {value === null ? "—" : formatTime(value)}
                    </span>
                    {achievedAt ? (
                        <time dateTime={achievedAt}>
                            {formatAccountDate(achievedAt)}
                        </time>
                    ) : (
                        <span>{context ?? "no result yet"}</span>
                    )}
                </div>
            ))}
        </section>
    )
}
