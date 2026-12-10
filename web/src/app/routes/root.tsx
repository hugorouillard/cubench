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
    const { account, sessionError, dismissSessionError } = useAuth()
    return (
        <AppLayout
            accountNav={
                account ? (
                    <AccountMenu account={account} />
                ) : (
                    <NavLink className="sign-in" to="/login">
                        Sign In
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
            <SessionOutlet
                key={account?.id ?? "guest"}
                accountId={account?.id}
            />
        </AppLayout>
    )
}

export default AppRoot
