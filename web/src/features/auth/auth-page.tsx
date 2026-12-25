import { faGithub, faGoogle } from "@fortawesome/free-brands-svg-icons"
import {
    faArrowRightToBracket,
    faUserPlus,
} from "@fortawesome/free-solid-svg-icons"
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome"
import { type FormEvent, useRef, useState } from "react"
import { authError } from "./auth-error"
import { AuthField } from "./auth-field"
import { useAuth } from "./use-auth"

const usernameInput = {
    label: "username",
    name: "username",
    autoComplete: "username",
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
        <section
            className="w-full max-w-xs"
            aria-labelledby="auth-register-title"
        >
            <h2
                className="mb-4 flex items-center gap-3 text-lg"
                id="auth-register-title"
            >
                <FontAwesomeIcon className="text-accent" icon={faUserPlus} />
                create account
            </h2>
            <form className="grid gap-3" onSubmit={submit}>
                <AuthField {...usernameInput} />
                <AuthField
                    label="email"
                    name="email"
                    type="email"
                    autoComplete="email"
                />
                <AuthField
                    label="confirm email"
                    name="confirmEmail"
                    type="email"
                />
                <AuthField
                    label="password"
                    name="password"
                    type="password"
                    minLength={8}
                    autoComplete="new-password"
                />
                <AuthField
                    label="confirm password"
                    name="confirmPassword"
                    type="password"
                    autoComplete="new-password"
                />
                {error && (
                    <p className="text-error" role="alert">
                        {error}
                    </p>
                )}
                <button
                    className="rounded-lg bg-accent p-3 text-page enabled:hover:bg-ink"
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
        <section className="w-full max-w-xs" aria-labelledby="auth-login-title">
            <h2
                className="mb-4 flex items-center gap-3 text-lg"
                id="auth-login-title"
            >
                <FontAwesomeIcon
                    className="text-accent"
                    icon={faArrowRightToBracket}
                />
                sign in
            </h2>
            <div className="grid grid-cols-2 gap-3">
                {(
                    [
                        ["google.com", "Google", faGoogle],
                        ["github.com", "GitHub", faGithub],
                    ] as const
                ).map(([id, name, icon]) => (
                    <button
                        key={id}
                        className="rounded-lg bg-surface p-3 text-base enabled:hover:text-accent"
                        type="button"
                        title={`Continue with ${name}`}
                        aria-label={`Continue with ${name}`}
                        disabled={pending !== null}
                        onClick={() =>
                            void act(() => loginWithProvider(id, remember))
                        }
                    >
                        <FontAwesomeIcon icon={icon} />
                    </button>
                ))}
            </div>
            <div className="my-3 flex items-center gap-3 text-muted *:flex-1 *:border-surface">
                <hr /> or <hr />
            </div>
            <form className="grid gap-3" onSubmit={submit}>
                <AuthField
                    ref={emailInput}
                    label="email"
                    name="email"
                    type="email"
                    autoComplete="username"
                />
                <AuthField
                    label="password"
                    name="password"
                    type="password"
                    autoComplete="current-password"
                />
                <label className="flex items-center gap-2 text-muted">
                    <input
                        className="size-4 accent-accent"
                        type="checkbox"
                        checked={remember}
                        onChange={(event) => setRemember(event.target.checked)}
                        disabled={pending !== null}
                    />
                    remember me
                </label>
                {error && (
                    <p className="text-error" role="alert">
                        {error}
                    </p>
                )}
                {notice && (
                    <p className="text-muted" role="status">
                        {notice}
                    </p>
                )}
                <button
                    className="rounded-lg bg-accent p-3 text-page enabled:hover:bg-ink"
                    type="submit"
                    disabled={pending !== null}
                >
                    {pending === "login" ? "signing in..." : "sign in"}
                </button>
                <button
                    className="justify-self-end text-muted enabled:hover:text-accent"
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
            className="w-full max-w-xs"
            aria-labelledby="auth-finish-title"
        >
            <h2 className="mb-4 text-lg" id="auth-finish-title">
                choose a username
            </h2>
            <form className="grid gap-3" onSubmit={submit}>
                <AuthField {...usernameInput} />
                <button
                    className="rounded-lg bg-accent p-3 text-page enabled:hover:bg-ink"
                    type="submit"
                    disabled={pending !== null}
                >
                    finish setup
                </button>
                {error && (
                    <p className="text-error" role="alert">
                        {error}
                    </p>
                )}
                <button
                    type="button"
                    className="justify-self-end text-muted enabled:hover:text-accent"
                    onClick={() => void act(logout)}
                    disabled={pending !== null}
                >
                    sign out
                </button>
            </form>
        </section>
    )
}

export const AuthPage = () => {
    const { session, signedIn, retry, logout, pending } = useAuth()
    const [error, setError] = useState("")
    return (
        <main className="mx-auto flex w-full max-w-4xl flex-col items-center justify-around gap-10 self-center py-6 text-sm md:flex-row md:items-start">
            <h1 className="sr-only">Account access</h1>
            {session.phase === "error" ? (
                <section className="w-full max-w-xs">
                    <p className="text-error" role="alert">
                        {error || session.message}
                    </p>
                    <div className="mt-3 flex items-center justify-between">
                        <button
                            className="rounded-lg bg-surface px-4 py-3 hover:text-accent"
                            type="button"
                            onClick={retry}
                        >
                            try again
                        </button>
                        {signedIn && (
                            <button
                                className="text-muted enabled:hover:text-accent"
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
                <>
                    <RegisterForm />
                    <LoginForm />
                </>
            )}
        </main>
    )
}
