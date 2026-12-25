import { faTriangleExclamation } from "@fortawesome/free-solid-svg-icons"
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome"
import { useState } from "react"
import { authError } from "./auth-error"
import { useAuth } from "./use-auth"

export const VerificationNotice = () => {
    const { email, emailVerified, pending, resendVerification } = useAuth()
    const [feedback, setFeedback] = useState<{
        message: string
        error: boolean
    }>()
    if (!email || emailVerified) return null

    async function resend() {
        setFeedback(undefined)
        try {
            await resendVerification()
            setFeedback({ message: "Verification email sent.", error: false })
        } catch (issue) {
            setFeedback({ message: authError(issue), error: true })
        }
    }

    return (
        <section
            className="flex flex-wrap items-center justify-between gap-4 rounded-lg border-2 border-surface p-4 text-sm"
            aria-label="Email verification"
        >
            <p className="flex items-center gap-3">
                <FontAwesomeIcon
                    className="shrink-0 text-xl text-muted"
                    icon={faTriangleExclamation}
                    aria-hidden="true"
                />
                Your email address is still not verified
            </p>
            <button
                className="rounded-lg bg-surface px-3 py-2 enabled:hover:text-accent"
                type="button"
                disabled={pending !== null}
                onClick={() => void resend()}
            >
                resend verification email
            </button>
            {feedback && (
                <div
                    className={
                        feedback.error
                            ? "basis-full text-error"
                            : "basis-full text-muted"
                    }
                    role={feedback.error ? "alert" : "status"}
                >
                    {feedback.message}
                </div>
            )}
        </section>
    )
}
