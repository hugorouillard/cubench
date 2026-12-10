import { queryOptions, useQuery } from "@tanstack/react-query"
import { request } from "../../../lib/api-client"
import type { AccountDetails } from "../../../types"

export const getAccountQueryOptions = () =>
    queryOptions({
        queryKey: ["account", "details"],
        queryFn: ({ signal }) =>
            request<AccountDetails>("/api/account", { signal }),
        staleTime: 30_000,
    })
export const useAccount = () => useQuery(getAccountQueryOptions())
