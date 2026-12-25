import {
    faCube,
    faEyeSlash,
    faSliders,
    faStopwatch,
    faXmark,
} from "@fortawesome/free-solid-svg-icons"
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome"
import { useRef } from "react"

type PracticeSettingsProps = {
    disabled: boolean
    hideTimer: boolean
    inspectionEnabled: boolean
    onHideTimerChange: (hidden: boolean) => void
    onInspectionChange: (enabled: boolean) => void
}

export const PracticeSettings = ({
    disabled,
    hideTimer,
    inspectionEnabled,
    onHideTimerChange,
    onInspectionChange,
}: PracticeSettingsProps) => {
    const dialog = useRef<HTMLDialogElement>(null)
    const opener = useRef<HTMLButtonElement>(null)
    const close = () => {
        dialog.current?.close()
        // Space should time a solve, not reactivate the restored opener.
        opener.current?.blur()
    }
    const controls = (
        <div className="grid gap-4 text-center text-xs text-muted *:grid *:rounded-lg *:bg-surface @lg:flex @lg:justify-center @lg:*:flex">
            <div role="group" aria-label="Solve modifiers">
                <button
                    className="p-3 enabled:hover:text-ink aria-pressed:text-accent"
                    type="button"
                    onClick={(event) => {
                        onHideTimerChange(!hideTimer)
                        if (!dialog.current?.open) event.currentTarget.blur()
                    }}
                    disabled={disabled}
                    aria-pressed={hideTimer}
                >
                    <FontAwesomeIcon icon={faEyeSlash} /> hide timer
                </button>
                <button
                    className="p-3 enabled:hover:text-ink aria-pressed:text-accent"
                    type="button"
                    onClick={(event) => {
                        onInspectionChange(!inspectionEnabled)
                        if (!dialog.current?.open) event.currentTarget.blur()
                    }}
                    disabled={disabled}
                    aria-pressed={inspectionEnabled}
                >
                    inspection
                </button>
            </div>
            <div role="group" aria-label="Practice mode">
                <span className="p-3 text-accent">
                    <FontAwesomeIcon icon={faStopwatch} /> timer
                </span>
                <button
                    className="p-3"
                    type="button"
                    disabled
                    title="Trainer mode is not available yet"
                >
                    <FontAwesomeIcon icon={faCube} /> trainer
                </button>
            </div>
            <div role="group" aria-label="Timer settings">
                <span className="p-3 text-accent">3x3</span>
            </div>
        </div>
    )

    return (
        <>
            <div
                className="hidden lg:block"
                role="group"
                aria-label="Practice settings"
            >
                {controls}
            </div>
            <button
                className="justify-self-center rounded-lg bg-surface px-4 py-3 text-xs text-muted hover:text-ink lg:hidden"
                type="button"
                ref={opener}
                onClick={() => dialog.current?.showModal()}
                disabled={disabled}
            >
                <FontAwesomeIcon icon={faSliders} /> practice settings
            </button>
            <dialog
                className="w-9/10 max-w-sm rounded-xl bg-page text-ink ring-4 ring-surface backdrop:bg-black/60"
                ref={dialog}
                aria-labelledby="practice-dialog-title"
                onCancel={close}
                onMouseDown={(event) => {
                    if (event.target === event.currentTarget) close()
                }}
            >
                <div className="@container grid gap-5 p-5 text-left">
                    <header className="flex items-center justify-between">
                        <h2 className="text-lg" id="practice-dialog-title">
                            Practice settings
                        </h2>
                        <button
                            className="size-9 text-muted hover:text-ink"
                            type="button"
                            onClick={close}
                            aria-label="Close"
                        >
                            <FontAwesomeIcon icon={faXmark} />
                        </button>
                    </header>
                    {controls}
                    <button
                        className="rounded-lg bg-accent px-4 py-3 text-sm text-page hover:bg-ink"
                        type="button"
                        onClick={close}
                    >
                        close
                    </button>
                </div>
            </dialog>
        </>
    )
}
