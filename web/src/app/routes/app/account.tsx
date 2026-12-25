import { useQuery } from "@tanstack/react-query"
import { Navigate } from "react-router"
import { AccountDashboard } from "../../../features/account/account-dashboard"
import { SignInMethods } from "../../../features/auth/sign-in-methods"
import { useAuth } from "../../../features/auth/use-auth"
import { VerificationNotice } from "../../../features/auth/verification-notice"
import { getSolvesQueryOptions } from "../../../features/solves/api/solves"
import type { Account } from "../../../types"
import { usePracticeSession } from "../../use-practice-session"

const SignedInDashboard = ({
    uid,
    account,
}: {
    uid: string
    account: Account
}) => {
    const history = useQuery(getSolvesQueryOptions(uid))
    const { applyAccount } = useAuth()
    const { pending, onPenalty, onDelete } = usePracticeSession()
    if (history.isError)
        return (
            <p className="text-sm text-error" role="alert">
                Could not load solve history: {history.error.message}
            </p>
        )
    if (history.isPending)
        return (
            <p className="text-sm text-muted" role="status">
                loading account history...
            </p>
        )
    return (
        <AccountDashboard
            uid={uid}
            account={account}
            solves={history.data}
            actions={{ disabled: pending, onPenalty, onDelete }}
            onAccountChange={applyAccount}
        />
    )
}

export const AccountRoute = () => {
    const { session } = useAuth()
    return session.phase === "ready" ? (
        <main className="grid grid-cols-1 content-start gap-8 pb-12">
            <VerificationNotice />
            <SignedInDashboard uid={session.uid} account={session.account} />
            <SignInMethods />
        </main>
    ) : (
        <Navigate to="/login" replace />
    )
}
