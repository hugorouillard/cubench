import { type QueryClient, useQuery } from "@tanstack/react-query"
import { Navigate, redirect } from "react-router"
import { AccountDashboard } from "../../../features/account/account-dashboard"
import { sessionQuery } from "../../../features/auth/api/get-session"
import { useAuth } from "../../../features/auth/use-auth"
import { getSolvesQueryOptions } from "../../../features/solves/api/solves"
import { ApiError } from "../../../lib/api-client"
import type { Account } from "../../../types"
import { usePracticeSession } from "../../use-practice-session"

export const loader = async (client: QueryClient) => {
    // Recheck the cookie on entry, even if a dashboard is cached.
    const account = await client.query({ ...sessionQuery, staleTime: 0 })
    if (account) return null
    client.removeQueries({ queryKey: ["account"] })
    return redirect("/login")
}

const SignedInDashboard = ({ account }: { account: Account }) => {
    const history = useQuery(getSolvesQueryOptions(account.id))
    const { applyAccount } = useAuth()
    const { pending, onPenalty, onDelete } = usePracticeSession()
    if (history.error instanceof ApiError && history.error.status === 401)
        return <Navigate to="/login" replace />
    if (history.isError)
        return (
            <p role="alert">
                Could not load solve history: {history.error.message}
            </p>
        )
    if (history.isPending)
        return <p role="status">loading account history...</p>
    return (
        <AccountDashboard
            account={account}
            solves={history.data}
            actions={{ disabled: pending, onPenalty, onDelete }}
            onAccountChange={applyAccount}
        />
    )
}

export const AccountRoute = () => {
    const { account } = useAuth()
    return account ? (
        <SignedInDashboard account={account} />
    ) : (
        <Navigate to="/login" replace />
    )
}
