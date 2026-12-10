import { Outlet } from "react-router"
import { AppLayout } from "../../components/layouts/app-layout"
import { useAuth } from "../../features/auth/useAuth"
import { ErrorNotification } from "../ErrorNotification"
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
        <AppLayout>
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
