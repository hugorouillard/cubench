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
            className="is-delete"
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
            <FontAwesomeIcon
                icon={faTrashCan}
                className="app-icon"
                aria-hidden="true"
            />
        </button>
    </>
)
