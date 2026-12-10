import {
    type QueryClient,
    useQuery,
    useQueryClient,
} from "@tanstack/react-query"
import { Navigate, redirect } from "react-router"
import { AccountDashboard } from "../../../features/account/account-dashboard"
import {
    getAccountQueryOptions,
    useAccount,
} from "../../../features/account/api/get-account"
import { useAuth } from "../../../features/auth/use-auth"
import { getSolvesQueryOptions } from "../../../features/solves/api/solves"
import { ApiError } from "../../../lib/api-client"
import { usePracticeSession } from "../../use-practice-session"

export const loader = async (queryClient: QueryClient) => {
    try {
        // Recheck the cookie on entry, even if a dashboard is cached.
        await queryClient.query({ ...getAccountQueryOptions(), staleTime: 0 })
        return null
    } catch (error) {
        if (error instanceof ApiError && error.status === 401) {
            queryClient.removeQueries({ queryKey: ["account"] })
            return redirect("/login")
        }
        throw error
    }
}

const SignedInDashboard = ({ accountId }: { accountId: number }) => {
    const details = useAccount()
    const history = useQuery({
        ...getSolvesQueryOptions(accountId),
        enabled: details.data?.id === accountId,
    })
    const queryClient = useQueryClient()
    const { applyAccount } = useAuth()
    const session = usePracticeSession()
    if (details.data && details.data.id !== accountId)
        return <Navigate to="/login" replace />
    const error = details.error ?? history.error
    if (error instanceof ApiError && error.status === 401)
        return <Navigate to="/login" replace />
    if (error)
        return <p role="alert">Could not load account: {error.message}</p>
    if (!details.data || !history.data)
        return <p role="status">loading account history...</p>
    return (
        <AccountDashboard
            account={details.data}
            solves={history.data}
            actions={{
                disabled: session.pending,
                onPenalty: session.onPenalty,
                onDelete: session.onDelete,
            }}
            onAccountChange={(updated) => {
                queryClient.setQueryData(
                    getAccountQueryOptions().queryKey,
                    (current) =>
                        current?.id === updated.id ? updated : current,
                )
                applyAccount(updated)
            }}
        />
    )
}

export const AccountRoute = () => {
    const { account, checking } = useAuth()
    if (checking) return <p role="status">checking account...</p>
    if (!account) return <Navigate to="/login" replace />
    return <SignedInDashboard accountId={account.id} />
}
