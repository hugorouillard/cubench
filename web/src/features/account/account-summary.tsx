import type { IconDefinition } from "@fortawesome/fontawesome-svg-core"
import { faPen } from "@fortawesome/free-solid-svg-icons"
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome"
import { faUserCircle } from "free-solid-svg-icons-v5"
import type { LifetimeSolveSummary } from "../../lib/solves/stats"
import type { AccountDetails } from "../../types"
import type { ActivitySummary } from "./activity"
import { formatAccountDate, formatSolvingTime } from "./format"

type AccountSummaryProps = {
    account: AccountDetails
    lifetime: LifetimeSolveSummary & ActivitySummary
    onEdit: () => void
}

export const AccountSummary = ({
    account,
    lifetime,
    onEdit,
}: AccountSummaryProps) => (
    <section
        className="relative flex flex-wrap items-center gap-6 rounded-lg bg-surface p-5 text-sm text-muted sm:pr-14"
        aria-labelledby="account-name"
    >
        <div className="grid w-full grid-cols-[auto_1fr] items-center gap-3 text-xs sm:w-72">
            <FontAwesomeIcon
                className="text-5xl sm:text-7xl"
                icon={faUserCircle as IconDefinition}
            />
            <div className="wrap-anywhere max-sm:pr-6">
                <h1
                    id="account-name"
                    className="mb-1 text-2xl text-ink sm:text-3xl"
                >
                    {account.display_name}
                </h1>
                Joined{" "}
                <time dateTime={account.created_at}>
                    {formatAccountDate(account.created_at)}
                </time>
                {lifetime.currentStreak > 0 && (
                    <p>
                        Current streak {lifetime.currentStreak}{" "}
                        {lifetime.currentStreak === 1 ? "day" : "days"}
                    </p>
                )}
            </div>
            <div
                className="col-span-full flex items-center gap-2"
                role="group"
                aria-label="Level unavailable"
            >
                — <span className="h-2 flex-1 rounded bg-page" /> —/—
            </div>
        </div>
        {account.bio && (
            <div className="grow basis-52">
                bio
                <p className="mt-1 whitespace-pre-line wrap-anywhere text-ink">
                    {account.bio}
                </p>
            </div>
        )}
        <dl
            className="grid grow-2 basis-md grid-cols-2 gap-4 sm:grid-cols-3"
            aria-label="Lifetime totals"
        >
            {[
                ["total solves", lifetime.loggedCount.toLocaleString()],
                [
                    "time solving",
                    formatSolvingTime(lifetime.totalRawDurationMs),
                ],
                ["active days", lifetime.totalActiveDays.toLocaleString()],
            ].map(([label, value]) => (
                <div key={label}>
                    <dt>{label}</dt>
                    <dd className="text-xl text-ink sm:text-2xl xl:text-3xl">
                        {value}
                    </dd>
                </div>
            ))}
        </dl>
        <button
            className="absolute top-2 right-2 size-9 rounded-lg hover:text-ink sm:inset-y-0 sm:right-0 sm:h-full sm:w-12 sm:hover:bg-page"
            type="button"
            onClick={onEdit}
            aria-label="Edit account"
            title="Edit account"
        >
            <FontAwesomeIcon icon={faPen} />
        </button>
    </section>
)
