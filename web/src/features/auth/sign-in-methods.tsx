import { type FormEvent, useState } from "react"
import { authError } from "./auth-error"
import { useAuth } from "./use-auth"
import "./auth-page.css"

const providers = [
    { id: "google.com", name: "Google" },
    { id: "github.com", name: "GitHub" },
] as const

export const SignInMethods = () => {
    const {
        email,
        emailVerified,
        methods,
        pending,
        linkProvider,
        linkPassword,
        resendVerification,
    } = useAuth()
    const [error, setError] = useState("")
    const [notice, setNotice] = useState("")
    const [addingPassword, setAddingPassword] = useState(false)
    const linkedPassword = methods.includes("password")

    async function act(message: string, work: () => Promise<void>) {
        setError("")
        setNotice("")
        try {
            await work()
            setNotice(message)
        } catch (issue) {
            setError(authError(issue))
        }
    }

    function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault()
        const data = new FormData(event.currentTarget)
        const password = String(data.get("password"))
        if (password !== data.get("confirmPassword")) {
            setNotice("")
            setError("The passwords don’t match.")
            return
        }
        void act("Email and password linked.", async () => {
            await linkPassword(password)
            setAddingPassword(false)
        })
    }

    return (
        <section
            className="sign-in-methods"
            aria-labelledby="sign-in-methods-title"
        >
            <h2 id="sign-in-methods-title">sign-in methods</h2>
            <p className="auth-message">
                Each linked method opens this account and its solves.
            </p>
            <ul>
                {providers.map(({ id, name }) => (
                    <li key={id}>
                        <span>{name}</span>
                        {methods.includes(id) ? (
                            <span>linked</span>
                        ) : (
                            <button
                                className="auth-secondary"
                                type="button"
                                disabled={pending !== null}
                                onClick={() =>
                                    void act(`${name} linked.`, () =>
                                        linkProvider(id),
                                    )
                                }
                            >
                                link {name}
                            </button>
                        )}
                    </li>
                ))}
                <li>
                    <span>email and password</span>
                    {linkedPassword ? (
                        <span>linked</span>
                    ) : email && emailVerified ? (
                        <button
                            className="auth-secondary"
                            type="button"
                            disabled={pending !== null}
                            aria-expanded={addingPassword}
                            onClick={() => setAddingPassword(!addingPassword)}
                        >
                            {addingPassword ? "cancel" : "add a password"}
                        </button>
                    ) : (
                        <span>requires a verified email</span>
                    )}
                </li>
            </ul>
            {linkedPassword && email && !emailVerified && (
                <p className="auth-message">
                    Confirm {email} is the right address for password resets.{" "}
                    <button
                        className="auth-text-button"
                        type="button"
                        disabled={pending !== null}
                        onClick={() =>
                            void act(
                                "Verification email sent.",
                                resendVerification,
                            )
                        }
                    >
                        resend verification email
                    </button>
                </p>
            )}
            {addingPassword && !linkedPassword && (
                <form className="auth-form auth-column" onSubmit={submit}>
                    <p className="auth-message">
                        Sign in with <strong>{email}</strong> and this password.
                    </p>
                    <input
                        type="email"
                        name="email"
                        autoComplete="username"
                        value={email ?? ""}
                        readOnly
                        hidden
                    />
                    <input
                        type="password"
                        name="password"
                        aria-label="new password"
                        placeholder="new password"
                        autoComplete="new-password"
                        required
                        minLength={8}
                        disabled={pending !== null}
                    />
                    <input
                        type="password"
                        name="confirmPassword"
                        aria-label="confirm password"
                        placeholder="confirm password"
                        autoComplete="new-password"
                        required
                        disabled={pending !== null}
                    />
                    <button
                        className="auth-submit"
                        type="submit"
                        disabled={pending !== null}
                    >
                        link email and password
                    </button>
                </form>
            )}
            {error && (
                <p className="auth-error" role="alert">
                    {error}
                </p>
            )}
            {notice && (
                <p className="auth-message" role="status">
                    {notice}
                </p>
            )}
        </section>
    )
}
