import { useQuery, useQueryClient } from "@tanstack/react-query"
import { type ReactNode, useState } from "react"
import type { Account } from "../../types"
import * as api from "./api/auth"
import { sessionQuery } from "./api/get-session"
import { AuthContext, type AuthOperation } from "./use-auth"

export const AuthProvider = ({ children }: { children: ReactNode }) => {
    const client = useQueryClient()
    const session = useQuery(sessionQuery)
    const [pending, setPending] = useState<AuthOperation | null>(null)

    const changeIdentity = async (
        operation: AuthOperation,
        request: () => Promise<Account | null>,
    ) => {
        setPending(operation)
        try {
            const account = await request()
            await client.cancelQueries({ queryKey: sessionQuery.queryKey })
            client.removeQueries({ queryKey: ["account"] })
            client.setQueryData(sessionQuery.queryKey, account)
        } finally {
            setPending(null)
        }
    }

    return (
        <AuthContext.Provider
            value={{
                account: session.data ?? null,
                checking: session.isPending,
                pending,
                sessionError: session.error
                    ? `Could not check your account: ${session.error.message}`
                    : "",
                dismissSessionError: () =>
                    client.setQueryData(
                        sessionQuery.queryKey,
                        session.data ?? null,
                    ),
                login: (input) =>
                    changeIdentity("login", () => api.login(input)),
                register: (input) =>
                    changeIdentity("register", () => api.register(input)),
                logout: () =>
                    changeIdentity("logout", async () => {
                        await api.logout()
                        return null
                    }),
                applyAccount: (updated) =>
                    client.setQueryData(sessionQuery.queryKey, (current) =>
                        current?.id === updated.id
                            ? { ...current, ...updated }
                            : current,
                    ),
            }}
        >
            {children}
        </AuthContext.Provider>
    )
}
