import { faGithub, faGoogle } from "@fortawesome/free-brands-svg-icons"
import {
    faArrowRightToBracket,
    faUserPlus,
} from "@fortawesome/free-solid-svg-icons"
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome"
import { type FormEvent, useRef, useState } from "react"
import { authError } from "./auth-error"
import { useAuth } from "./use-auth"
import "./auth-page.css"

const usernameInput = {
    name: "username",
    minLength: 3,
    maxLength: 32,
    pattern: "[A-Za-z0-9_\\-]+",
}

const RegisterForm = () => {
    const { register, pending } = useAuth()
    const [error, setError] = useState("")

    async function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault()
        const data = new FormData(event.currentTarget)
        const email = String(data.get("email")).trim()
        const password = String(data.get("password"))
        if (
            email.toLowerCase() !==
            String(data.get("confirmEmail")).trim().toLowerCase()
        ) {
            setError("The email addresses don’t match.")
            return
        }
        if (password !== data.get("confirmPassword")) {
            setError("The passwords don’t match.")
            return
        }
        setError("")
        try {
            await register(email, password, String(data.get("username")))
        } catch (issue) {
            setError(authError(issue))
        }
    }

    return (
        <section className="auth-column" aria-labelledby="auth-register-title">
            <h2 id="auth-register-title">
                <FontAwesomeIcon
                    className="app-icon"
                    icon={faUserPlus}
                    aria-hidden="true"
                />
                create account
            </h2>
            <form className="auth-form" onSubmit={submit}>
                <input
                    {...usernameInput}
                    required
                    autoComplete="username"
                    aria-label="username"
                    placeholder="username"
                    disabled={pending !== null}
                />
                <input
                    required
                    name="email"
                    type="email"
                    autoComplete="email"
                    aria-label="email"
                    placeholder="email"
                    disabled={pending !== null}
                />
                <input
                    required
                    name="confirmEmail"
                    type="email"
                    aria-label="confirm email"
                    placeholder="confirm email"
                    disabled={pending !== null}
                />
                <input
                    required
                    name="password"
                    type="password"
                    minLength={8}
                    autoComplete="new-password"
                    aria-label="password"
                    placeholder="password"
                    disabled={pending !== null}
                />
                <input
                    required
                    name="confirmPassword"
                    type="password"
                    autoComplete="new-password"
                    aria-label="confirm password"
                    placeholder="confirm password"
                    disabled={pending !== null}
                />
                {error && (
                    <p className="auth-error" role="alert">
                        {error}
                    </p>
                )}
                <button
                    className="auth-submit"
                    type="submit"
                    disabled={pending !== null}
                >
                    {pending === "register"
                        ? "creating account..."
                        : "create account"}
                </button>
            </form>
        </section>
    )
}

const LoginForm = () => {
    const { login, loginWithProvider, resetPassword, pending } = useAuth()
    const [remember, setRemember] = useState(true)
    const [error, setError] = useState("")
    const [notice, setNotice] = useState("")
    const emailInput = useRef<HTMLInputElement>(null)

    async function act(work: () => Promise<void>) {
        setError("")
        setNotice("")
        try {
            await work()
        } catch (issue) {
            setError(authError(issue))
        }
    }

    function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault()
        const data = new FormData(event.currentTarget)
        void act(() =>
            login(
                String(data.get("email")).trim(),
                String(data.get("password")),
                remember,
            ),
        )
    }

    async function reset() {
        if (!emailInput.current?.reportValidity()) return
        const email = emailInput.current.value.trim()
        await act(async () => {
            await resetPassword(email)
            setNotice(
                "If an account uses that email, you’ll receive a password reset link.",
            )
        })
    }

    return (
        <section className="auth-column" aria-labelledby="auth-login-title">
            <h2 id="auth-login-title">
                <FontAwesomeIcon
                    className="app-icon"
                    icon={faArrowRightToBracket}
                    aria-hidden="true"
                />
                sign in
            </h2>
            <div className="auth-social">
                <button
                    className="auth-secondary"
                    type="button"
                    title="Continue with Google"
                    aria-label="Continue with Google"
                    disabled={pending !== null}
                    onClick={() =>
                        void act(() =>
                            loginWithProvider("google.com", remember),
                        )
                    }
                >
                    <FontAwesomeIcon icon={faGoogle} aria-hidden="true" />
                </button>
                <button
                    className="auth-secondary"
                    type="button"
                    title="Continue with GitHub"
                    aria-label="Continue with GitHub"
                    disabled={pending !== null}
                    onClick={() =>
                        void act(() =>
                            loginWithProvider("github.com", remember),
                        )
                    }
                >
                    <FontAwesomeIcon icon={faGithub} aria-hidden="true" />
                </button>
            </div>
            <div className="auth-divider">or</div>
            <form className="auth-form" onSubmit={submit}>
                <input
                    ref={emailInput}
                    required
                    name="email"
                    type="email"
                    autoComplete="username"
                    aria-label="email"
                    placeholder="email"
                    disabled={pending !== null}
                />
                <input
                    required
                    name="password"
                    type="password"
                    autoComplete="current-password"
                    aria-label="password"
                    placeholder="password"
                    disabled={pending !== null}
                />
                <label className="auth-remember">
                    <input
                        type="checkbox"
                        checked={remember}
                        onChange={(event) => setRemember(event.target.checked)}
                        disabled={pending !== null}
                    />{" "}
                    remember me
                </label>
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
                <button
                    className="auth-submit"
                    type="submit"
                    disabled={pending !== null}
                >
                    {pending === "login" ? "signing in..." : "sign in"}
                </button>
                <button
                    className="auth-text-button"
                    type="button"
                    onClick={() => void reset()}
                    disabled={pending !== null}
                >
                    {pending === "reset"
                        ? "sending reset link..."
                        : "forgot password?"}
                </button>
            </form>
        </section>
    )
}

const FinishSignup = ({ initialError }: { initialError?: string }) => {
    const { pending, createProfile, logout } = useAuth()
    const [error, setError] = useState(initialError ?? "")

    async function act(work: () => Promise<void>) {
        setError("")
        try {
            await work()
        } catch (issue) {
            setError(authError(issue))
        }
    }

    function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault()
        const data = new FormData(event.currentTarget)
        void act(() => createProfile(String(data.get("username"))))
    }

    return (
        <section
            className="auth-column auth-finish"
            aria-labelledby="auth-finish-title"
        >
            <h2 id="auth-finish-title">choose a username</h2>
            <form className="auth-form" onSubmit={submit}>
                <input
                    {...usernameInput}
                    required
                    autoComplete="username"
                    aria-label="username"
                    placeholder="username"
                    disabled={pending !== null}
                />
                <button
                    className="auth-submit"
                    type="submit"
                    disabled={pending !== null}
                >
                    finish setup
                </button>
            </form>
            {error && (
                <p className="auth-error" role="alert">
                    {error}
                </p>
            )}
            <div className="auth-finish-actions">
                <button
                    type="button"
                    className="auth-text-button"
                    onClick={() => void act(logout)}
                    disabled={pending !== null}
                >
                    sign out
                </button>
            </div>
        </section>
    )
}

export const AuthPage = () => {
    const { session, signedIn, retry, logout, pending } = useAuth()
    const [error, setError] = useState("")
    return (
        <main className="auth-page page-width">
            {session.phase === "error" ? (
                <section className="auth-column auth-finish">
                    <p className="auth-error" role="alert">
                        {error || session.message}
                    </p>
                    <div className="auth-finish-actions">
                        <button
                            className="auth-secondary"
                            type="button"
                            onClick={retry}
                        >
                            try again
                        </button>
                        {signedIn && (
                            <button
                                className="auth-text-button"
                                type="button"
                                disabled={pending !== null}
                                onClick={() =>
                                    void logout().catch((issue) =>
                                        setError(authError(issue)),
                                    )
                                }
                            >
                                sign out
                            </button>
                        )}
                    </div>
                </section>
            ) : session.phase === "onboarding" ? (
                <FinishSignup initialError={session.error} />
            ) : (
                <div className="auth-columns">
                    <RegisterForm />
                    <LoginForm />
                </div>
            )}
        </main>
    )
}
