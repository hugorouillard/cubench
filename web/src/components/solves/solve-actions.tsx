import { faTrashCan } from "@fortawesome/free-solid-svg-icons"
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome"
import { formatTime } from "../../lib/solves/time"
import type { Penalty, Solve } from "../../types"

export type SolveActionsProps = {
    disabled: boolean
    onPenalty: (solve: Solve, penalty: Penalty) => void
    onDelete: (solve: Solve) => void
}

export const SolveActions = ({
    solve,
    label,
    disabled,
    onPenalty,
    onDelete,
}: SolveActionsProps & { solve: Solve; label: string }) => (
    <>
        {(["plus2", "dnf"] as const).map((penalty) => {
            const name = penalty === "plus2" ? "+2" : "DNF"
            return (
                <button
                    key={penalty}
                    className="size-8 rounded text-xs enabled:hover:bg-accent enabled:hover:text-page aria-pressed:bg-accent aria-pressed:text-page"
                    type="button"
                    disabled={disabled}
                    aria-pressed={solve.penalty === penalty}
                    aria-label={`Toggle ${name} penalty for ${label}`}
                    onClick={() => onPenalty(solve, penalty)}
                >
                    {name.toLowerCase()}
                </button>
            )
        })}
        <button
            className="size-8 rounded text-xs enabled:hover:bg-error enabled:hover:text-page"
            type="button"
            disabled={disabled}
            aria-label={`Delete ${label}`}
            onClick={() => {
                if (
                    window.confirm(
                        `Delete the ${formatTime(solve.duration_ms)} solve?`,
                    )
                )
                    onDelete(solve)
            }}
        >
            <FontAwesomeIcon icon={faTrashCan} />
        </button>
    </>
)
