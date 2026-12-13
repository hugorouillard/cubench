import type { IconDefinition } from "@fortawesome/fontawesome-svg-core"
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome"
import { faUser } from "free-regular-svg-icons-v5"
import { Navigate, NavLink, Outlet, useMatch } from "react-router"
import { AppLayout } from "../../components/layouts/app-layout"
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
        <AppLayout
            accountNav={
                account ? (
                    <AccountMenu account={account} />
                ) : (
                    <NavLink
                        to="/login"
                        data-nav-item="login"
                        aria-label={loginLabel}
                        title={loginLabel}
                    >
                        <FontAwesomeIcon
                            className="app-icon"
                            icon={faUser as IconDefinition}
                            fixedWidth
                            aria-hidden="true"
                        />
                    </NavLink>
                )
            }
        >
            {session.phase === "checking" ? (
                <p role="status">checking account...</p>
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
        </AppLayout>
    )
}

export default AppRoot
