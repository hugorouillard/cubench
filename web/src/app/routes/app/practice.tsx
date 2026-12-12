import { faRotateRight } from "@fortawesome/free-solid-svg-icons/faRotateRight"
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome"
import { useMutation } from "@tanstack/react-query"
import { useMemo, useState } from "react"
import { useAuth } from "../../../features/auth/use-auth"
import { PracticeSettings } from "../../../features/timer/practice-settings"
import { SessionPanel } from "../../../features/timer/session-panel"
import { formatInspectionTime } from "../../../features/timer/timer"
import { useScramble } from "../../../features/timer/use-scramble"
import { type TimerPhase, useTimer } from "../../../features/timer/use-timer"
import { summarizeSolves } from "../../../lib/solves/stats"
import { formatTime } from "../../../lib/solves/time"
import { usePracticeSession } from "../../use-practice-session"
import "./practice.css"

const phaseInstruction = (phase: TimerPhase, inspect: boolean) => {
    switch (phase) {
        case "holding":
        case "inspection-holding":
            return "keep holding"
        case "ready":
        case "inspection-ready":
            return "release to start"
        case "inspection":
            return "space to start"
        case "running":
            return "space to stop"
        default:
            return inspect
                ? "space to inspect"
                : phase === "stopped"
                  ? "hold space for next solve"
                  : "hold space to start"
    }
}

export const PracticeRoute = () => {
    const { session: auth } = useAuth()
    const session = usePracticeSession()
    const { scramble, error, next } = useScramble()
    const [settingsOpen, setSettingsOpen] = useState(false)
    const [hideTimer, setHideTimer] = useState(false)
    const [inspectionEnabled, setInspectionEnabled] = useState(false)
    const save = useMutation({ mutationFn: session.save, onSuccess: next })
    const unsaved = save.isPending || save.isError ? save.variables : undefined
    const { phase, elapsedMs } = useTimer(
        Boolean(scramble && !unsaved && !settingsOpen),
        inspectionEnabled,
        (duration_ms, penalty) => {
            save.mutate({
                id: crypto.randomUUID(),
                recorded_at: new Date().toISOString(),
                duration_ms,
                penalty,
                scramble,
            })
        },
    )
    const inspecting = phase.startsWith("inspection")
    const latest = unsaved ?? session.solves[0]
    const time = inspecting
        ? formatInspectionTime(elapsedMs)
        : phase === "running"
          ? formatTime(elapsedMs)
          : latest
            ? formatTime(latest.duration_ms, latest.penalty)
            : "0.00"
    const summary = useMemo(
        () => summarizeSolves(session.solves),
        [session.solves],
    )
    const clearSession = () => {
        const message =
            auth.phase === "ready"
                ? "Clear this practice session? Your saved solves will remain in your account."
                : "Clear this practice session? This cannot be undone."
        if (window.confirm(message)) session.clear()
    }
    return (
        <main
            className="practice-view page-width"
            data-phase={phase}
            data-focused={inspecting || phase === "running" || undefined}
        >
            <div className="practice-workspace">
                <PracticeSettings
                    open={settingsOpen}
                    disabled={Boolean(unsaved)}
                    hideTimer={hideTimer}
                    inspectionEnabled={inspectionEnabled}
                    onOpenChange={setSettingsOpen}
                    onHideTimerChange={setHideTimer}
                    onInspectionChange={setInspectionEnabled}
                />
                <section className="timer-stage" aria-label="Timer">
                    <button
                        className="scramble"
                        type="button"
                        onClick={next}
                        disabled={Boolean(unsaved) || (!scramble && !error)}
                        title="Generate another scramble"
                    >
                        {scramble || error || "preparing scramble..."}
                    </button>
                    <div
                        className={`timer-readout${hideTimer ? " timer-readout--hidden" : ""}`}
                        aria-live="off"
                    >
                        {time}
                    </div>
                    <div className="timer-results">
                        <div
                            className="session-stats focus-chrome"
                            role="group"
                            aria-label="Current statistics"
                        >
                            {(
                                [
                                    ["mean", summary.mean],
                                    ["ao5", summary.currentAo5],
                                    ["ao12", summary.currentAo12],
                                    ["best ao5", summary.bestAo5],
                                    ["best", summary.bestSingle],
                                ] as const
                            ).map(([label, duration]) => (
                                <div
                                    key={label}
                                    className={
                                        label === "ao5" || label === "ao12"
                                            ? "session-stat--primary"
                                            : undefined
                                    }
                                >
                                    <span>{label}</span>
                                    <strong>
                                        {duration === null
                                            ? "--"
                                            : formatTime(duration)}
                                    </strong>
                                </div>
                            ))}
                        </div>
                        <div className="timer-controls">
                            <div className="timer-status" aria-live="polite">
                                <span className="keycap">space</span>
                                <span>
                                    {phaseInstruction(phase, inspectionEnabled)}
                                </span>
                            </div>
                        </div>
                        <div className="post-solve" aria-live="polite">
                            {save.isPending && <span>saving solve...</span>}
                            {save.isError && (
                                <>
                                    <span role="alert">
                                        Failed to save result:{" "}
                                        {save.error.message}
                                    </span>
                                    <button
                                        className="post-solve-retry"
                                        type="button"
                                        onClick={() =>
                                            save.mutate(save.variables)
                                        }
                                    >
                                        <FontAwesomeIcon
                                            className="app-icon"
                                            icon={faRotateRight}
                                            aria-hidden="true"
                                        />
                                        Retry saving result
                                    </button>
                                </>
                            )}
                        </div>
                    </div>
                </section>
                <SessionPanel
                    solves={session.solves}
                    historyStatus={session.historyStatus}
                    disabled={session.pending || save.isPending}
                    onPenalty={session.onPenalty}
                    onDelete={session.onDelete}
                    onClear={clearSession}
                />
            </div>
        </main>
    )
}
