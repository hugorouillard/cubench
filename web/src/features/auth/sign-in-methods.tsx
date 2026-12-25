import { type FormEvent, useState } from "react"
import { authError } from "./auth-error"
import { AuthField } from "./auth-field"
import { useAuth } from "./use-auth"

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
            className="grid gap-3 text-sm text-muted"
            aria-labelledby="sign-in-methods-title"
        >
            <h2 id="sign-in-methods-title" className="text-base text-ink">
                sign-in methods
            </h2>
            <p>Each linked method opens this account and its solves.</p>
            <ul className="grid max-w-md gap-2 *:flex *:min-h-9 *:flex-wrap *:items-center *:justify-between *:gap-2">
                {providers.map(({ id, name }) => (
                    <li key={id}>
                        <span>{name}</span>
                        {methods.includes(id) ? (
                            <span>linked</span>
                        ) : (
                            <button
                                className="rounded-lg bg-surface px-3 py-2 text-ink enabled:hover:text-accent"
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
                            className="rounded-lg bg-surface px-3 py-2 text-ink enabled:hover:text-accent"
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
            {addingPassword && !linkedPassword && (
                <form className="grid max-w-xs gap-3" onSubmit={submit}>
                    <p className="wrap-anywhere">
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
                    <AuthField
                        type="password"
                        name="password"
                        label="new password"
                        autoComplete="new-password"
                        minLength={8}
                    />
                    <AuthField
                        type="password"
                        name="confirmPassword"
                        label="confirm password"
                        autoComplete="new-password"
                    />
                    <button
                        className="rounded-lg bg-accent p-3 text-page enabled:hover:bg-ink"
                        type="submit"
                        disabled={pending !== null}
                    >
                        link email and password
                    </button>
                </form>
            )}
            {error && (
                <p className="text-error" role="alert">
                    {error}
                </p>
            )}
            {notice && <p role="status">{notice}</p>}
        </section>
    )
}
