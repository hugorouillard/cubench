import { queryOptions } from "@tanstack/react-query"
import { request } from "../../../lib/api-client"
import type { Penalty, Solve, SolveInput } from "../../../types"

export const getSolvesQueryOptions = (accountId: number | undefined) =>
    queryOptions({
        queryKey: ["account", accountId, "solves"],
        enabled: accountId !== undefined,
        queryFn: ({ signal }) => request<Solve[]>("/api/solves", { signal }),
    })

export const createSolve = (solve: SolveInput) =>
    request<Solve>("/api/solves", {
        method: "POST",
        body: JSON.stringify(solve),
        signal: AbortSignal.timeout(10_000),
    })
export const updatePenalty = (id: string, penalty: Penalty) =>
    request<Solve>(`/api/solves/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ penalty }),
    })
export const deleteSolve = (id: string) =>
    request<void>(`/api/solves/${id}`, { method: "DELETE" })
