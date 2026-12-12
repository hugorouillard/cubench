import { queryOptions } from "@tanstack/react-query"
import { authenticatedRequest } from "../../../lib/authenticated-request"
import type { Penalty, Solve, SolveInput } from "../../../types"

export const getSolvesQueryOptions = (uid: string | undefined) =>
    queryOptions({
        queryKey: ["account", uid, "solves"],
        enabled: uid !== undefined,
        queryFn: ({ signal }) =>
            uid
                ? authenticatedRequest<Solve[]>(uid, "/api/solves", { signal })
                : [],
    })

export const createSolve = (uid: string, solve: SolveInput) =>
    authenticatedRequest<Solve>(uid, "/api/solves", {
        method: "POST",
        body: JSON.stringify(solve),
        signal: AbortSignal.timeout(10_000),
    })
export const updatePenalty = (uid: string, id: string, penalty: Penalty) =>
    authenticatedRequest<Solve>(uid, `/api/solves/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ penalty }),
    })
export const deleteSolve = (uid: string, id: string) =>
    authenticatedRequest<void>(uid, `/api/solves/${id}`, { method: "DELETE" })
