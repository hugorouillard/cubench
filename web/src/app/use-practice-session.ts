import { useMutation, useQueryClient } from "@tanstack/react-query"
import { useState } from "react"
import { useOutletContext } from "react-router"
import * as api from "../features/solves/api/solves"
import { togglePenalty } from "../lib/solves/time"
import type { Penalty, Solve, SolveInput } from "../types"

// The current session lasts across routes, not across identities or reloads.
export const useSessionState = (accountId?: number) => {
    const [solves, setSolves] = useState<Solve[]>([])
    const queryClient = useQueryClient()
    const invalidateHistory = () => {
        if (accountId !== undefined)
            void queryClient.invalidateQueries({
                queryKey: api.getSolvesQueryOptions(accountId).queryKey,
            })
    }

    const save = async (input: SolveInput) => {
        const solve =
            accountId === undefined
                ? { ...input, created_at: input.recorded_at }
                : await api.createSolve(input)
        setSolves((current) => [solve, ...current])
        invalidateHistory()
    }

    const edit = useMutation({
        mutationFn: async ({
            solve,
            selected,
        }: {
            solve: Solve
            selected: Penalty
        }) => {
            const penalty = togglePenalty(solve.penalty, selected)
            const updated =
                accountId === undefined
                    ? { ...solve, penalty }
                    : await api.updatePenalty(solve.id, penalty)
            setSolves((current) =>
                current.map((item) => (item.id === solve.id ? updated : item)),
            )
            invalidateHistory()
        },
    })
    const remove = useMutation({
        mutationFn: async (solve: Solve) => {
            if (accountId !== undefined) await api.deleteSolve(solve.id)
            setSolves((current) =>
                current.filter((item) => item.id !== solve.id),
            )
            invalidateHistory()
        },
    })
    return {
        solves,
        save,
        clear: () => setSolves([]),
        onPenalty: (solve: Solve, selected: Penalty) =>
            edit.mutate({ solve, selected }),
        onDelete: remove.mutate,
        pending: edit.isPending || remove.isPending,
        error: edit.error ?? remove.error,
        dismissError: () => {
            edit.reset()
            remove.reset()
        },
    }
}

export const usePracticeSession = () =>
    useOutletContext<ReturnType<typeof useSessionState>>()
