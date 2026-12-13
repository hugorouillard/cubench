import { faTriangleExclamation } from "@fortawesome/free-solid-svg-icons"
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome"
import { useState } from "react"
import { authError } from "./auth-error"
import { useAuth } from "./use-auth"
import "./auth-page.css"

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
            className="verification-notice"
            aria-label="Email verification"
        >
            <p>
                <FontAwesomeIcon
                    icon={faTriangleExclamation}
                    aria-hidden="true"
                />
                Your email address is still not verified
            </p>
            <button
                className="auth-secondary"
                type="button"
                disabled={pending !== null}
                onClick={() => void resend()}
            >
                resend verification email
            </button>
            {feedback && (
                <div
                    className={feedback.error ? "auth-error" : "auth-message"}
                    role={feedback.error ? "alert" : "status"}
                >
                    {feedback.message}
                </div>
            )}
        </section>
    )
}
