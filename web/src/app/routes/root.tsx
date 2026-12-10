import type { IconDefinition } from "@fortawesome/fontawesome-svg-core"
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome"
import { faUser } from "free-regular-svg-icons-v5"
import { NavLink, Outlet } from "react-router"
import { AppLayout } from "../../components/layouts/app-layout"
import { ErrorNotification } from "../../components/ui/error-notification"
import { AccountMenu } from "../../features/auth/account-menu"
import { useAuth } from "../../features/auth/use-auth"
import { useSessionState } from "../use-practice-session"

const SessionOutlet = ({ accountId }: { accountId?: number }) => {
    const session = useSessionState(accountId)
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
    const { account, checking, sessionError, dismissSessionError } = useAuth()
    return (
        <AppLayout
            accountNav={
                account ? (
                    <AccountMenu account={account} />
                ) : (
                    <NavLink
                        to="/login"
                        data-nav-item="login"
                        aria-label="Sign In"
                        title="Sign In"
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
            {sessionError && (
                <ErrorNotification
                    message={sessionError}
                    onDismiss={dismissSessionError}
                />
            )}
            {checking ? (
                <p role="status">checking account...</p>
            ) : (
                <SessionOutlet
                    key={account?.id ?? "guest"}
                    accountId={account?.id}
                />
            )}
        </AppLayout>
    )
}

export default AppRoot
