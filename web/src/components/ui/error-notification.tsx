import { faCircleExclamation, faXmark } from "@fortawesome/free-solid-svg-icons"
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome"

export const ErrorNotification = ({
    message,
    onDismiss,
}: {
    message: string
    onDismiss: () => void
}) => (
    <aside
        className="fixed inset-x-4 top-4 z-50 ml-auto flex max-w-sm items-start gap-3 rounded-lg border border-error bg-surface p-4 text-sm"
        role="alert"
    >
        <div className="wrap-anywhere">
            <p className="mb-1 flex items-center gap-2 text-error">
                <FontAwesomeIcon icon={faCircleExclamation} /> Error
            </p>
            {message}
        </div>
        <button
            className="-m-1 ml-auto size-8 shrink-0 text-muted hover:text-ink"
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss error"
        >
            <FontAwesomeIcon icon={faXmark} />
        </button>
    </aside>
)
