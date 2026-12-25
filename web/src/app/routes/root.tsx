import type { IconDefinition } from "@fortawesome/fontawesome-svg-core"
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome"
import { faUser } from "free-regular-svg-icons-v5"
import { Navigate, NavLink, Outlet, useMatch } from "react-router"
import { Footer } from "../../components/layouts/footer"
import { Header } from "../../components/layouts/header"
import { ErrorNotification } from "../../components/ui/error-notification"
import { AccountMenu } from "../../features/auth/account-menu"
import { useAuth } from "../../features/auth/use-auth"
import { useSessionState } from "../use-practice-session"

const SessionOutlet = ({
    identity,
}: {
    identity?: { id: number; uid: string }
}) => {
    const session = useSessionState(identity)
    return (
        <>
            {session.error && (
                <ErrorNotification
                    message={session.error.message}
                    onDismiss={session.dismissError}
                />
            )}
            <Outlet context={session} />
        </>
    )
}

const AppRoot = () => {
    const { session } = useAuth()
    const login = useMatch("/login")
    const identity =
        session.phase === "ready"
            ? { id: session.account.id, uid: session.uid }
            : undefined
    const account = session.phase === "ready" ? session.account : null
    const loginLabel =
        session.phase === "onboarding" ? "Finish account setup" : "Sign In"
    return (
        <div className="group mx-auto grid min-h-svh max-w-384 grid-cols-1 grid-rows-[auto_1fr_auto] gap-5 p-4 sm:px-8 sm:py-6">
            <Header>
                {account ? (
                    <AccountMenu account={account} />
                ) : (
                    <NavLink
                        to="/login"
                        className="ml-auto grid size-10 place-items-center text-login hover:text-ink"
                        aria-label={loginLabel}
                        title={loginLabel}
                    >
                        <FontAwesomeIcon icon={faUser as IconDefinition} />
                    </NavLink>
                )}
            </Header>
            {session.phase === "checking" ? (
                <p
                    className="place-self-center text-sm text-muted"
                    role="status"
                >
                    checking account...
                </p>
            ) : session.phase === "onboarding" || session.phase === "error" ? (
                login ? (
                    <Outlet />
                ) : (
                    <Navigate to="/login" replace />
                )
            ) : (
                <SessionOutlet
                    key={identity?.uid ?? "guest"}
                    identity={identity}
                />
            )}
            <Footer />
        </div>
    )
}

export default AppRoot
