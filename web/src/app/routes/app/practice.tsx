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

const phaseInstruction = (phase: TimerPhase, inspect: boolean) => {
    switch (phase) {
        case "holding":
        case "inspection-holding":
            return ["keep holding", "text-error"]
        case "ready":
        case "inspection-ready":
            return ["release to start", "text-ready"]
        case "inspection":
            return ["hold to start", "text-accent"]
        case "running":
            return ["press to stop", "text-accent"]
        default:
            return [
                inspect
                    ? "press to inspect"
                    : phase === "stopped"
                      ? "hold for next solve"
                      : "hold to start",
                "text-ink",
            ]
    }
}

export const PracticeRoute = () => {
    const { session: auth } = useAuth()
    const session = usePracticeSession()
    const { scramble, error, next } = useScramble()
    const [hideTimer, setHideTimer] = useState(false)
    const [inspectionEnabled, setInspectionEnabled] = useState(false)
    const save = useMutation({ mutationFn: session.save, onSuccess: next })
    const unsaved = save.isPending || save.isError ? save.variables : undefined
    const { phase, elapsedMs } = useTimer(
        Boolean(scramble && !unsaved),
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
    const focused = inspecting || phase === "running"
    const [instruction, color] = phaseInstruction(phase, inspectionEnabled)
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
            className={
                focused
                    ? "fixed inset-0 grid"
                    : "grid grid-cols-1 gap-10 self-center lg:grid-cols-[1fr_20rem] xl:grid-cols-[1fr_24rem]"
            }
            data-phase={phase}
            data-focused={focused || undefined}
        >
            <h1 className="sr-only">Practice</h1>
            <section
                className={
                    focused
                        ? "@container grid place-items-center"
                        : "@container grid min-h-[min(70svh,38rem)] grid-rows-[auto_1fr_auto_1fr_auto] gap-5 text-center text-muted lg:min-h-0"
                }
                aria-label="Timer"
            >
                {!focused && (
                    <>
                        <PracticeSettings
                            disabled={Boolean(unsaved)}
                            hideTimer={hideTimer}
                            inspectionEnabled={inspectionEnabled}
                            onHideTimerChange={setHideTimer}
                            onInspectionChange={setInspectionEnabled}
                        />
                        <button
                            className="max-w-5xl self-end justify-self-center text-balance py-2 leading-relaxed enabled:hover:text-ink @lg:text-xl @2xl:text-2xl @4xl:text-3xl"
                            type="button"
                            onClick={next}
                            disabled={Boolean(unsaved) || (!scramble && !error)}
                            title="Generate another scramble"
                        >
                            {scramble || error || "preparing scramble..."}
                        </button>
                    </>
                )}
                <div
                    role="timer"
                    className={`text-[min(21cqi,18svh,10rem)] leading-none tracking-tighter ${color} ${hideTimer && phase === "running" ? "opacity-0" : ""}`}
                >
                    {time}
                </div>
                {!focused && (
                    <div className="grid justify-items-center gap-4 self-start text-xs">
                        <dl
                            aria-label="Current statistics"
                            className="flex w-full max-w-xl flex-wrap justify-center gap-y-3"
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
                                    className="basis-1/3 px-1 @xl:basis-1/5"
                                >
                                    <dt className="mb-1">{label}</dt>
                                    <dd
                                        className={
                                            label === "ao5" || label === "ao12"
                                                ? "text-lg text-ink @xl:text-xl"
                                                : "text-base"
                                        }
                                    >
                                        {duration === null
                                            ? "--"
                                            : formatTime(duration)}
                                    </dd>
                                </div>
                            ))}
                        </dl>
                        {save.isPending && <p role="status">saving solve...</p>}
                        {save.isError && (
                            <>
                                <p className="text-error" role="alert">
                                    Failed to save result: {save.error.message}
                                </p>
                                <button
                                    className="rounded-lg bg-error px-4 py-3 text-page hover:bg-ink"
                                    type="button"
                                    onClick={() => save.mutate(save.variables)}
                                >
                                    <FontAwesomeIcon icon={faRotateRight} />{" "}
                                    Retry saving result
                                </button>
                            </>
                        )}
                    </div>
                )}
                <p
                    className={focused ? "sr-only" : "text-xs"}
                    aria-live="polite"
                >
                    <kbd className="mr-2 inline-block rounded border border-line bg-surface px-3 py-1">
                        space
                    </kbd>{" "}
                    {instruction}
                </p>
            </section>
            <SessionPanel
                solves={session.solves}
                historyStatus={session.historyStatus}
                disabled={session.pending || save.isPending}
                onPenalty={session.onPenalty}
                onDelete={session.onDelete}
                onClear={clearSession}
            />
        </main>
    )
}
