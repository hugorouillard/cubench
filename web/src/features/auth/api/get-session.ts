import { queryOptions } from "@tanstack/react-query"
import { ApiError, request } from "../../../lib/api-client"
import type { Account } from "../../../types"

export const sessionQuery = queryOptions({
    queryKey: ["auth", "session"],
    staleTime: Infinity,
    queryFn: async ({ signal }): Promise<Account | null> => {
        try {
            return await request<Account>("/api/auth/session", {
                signal: AbortSignal.any([signal, AbortSignal.timeout(5_000)]),
            })
        } catch (error) {
            if (error instanceof ApiError && error.status === 401) return null
            throw error
        }
    },
})
