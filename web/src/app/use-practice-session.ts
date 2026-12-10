import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useMemo } from "react"
import { useOutletContext } from "react-router"
import * as api from "../features/solves/api/solves"
import { togglePenalty } from "../lib/solves/time"
import type { Penalty, Solve, SolveInput } from "../types"
import {
    isGuestSolve,
    isSolveId,
    useStoredSessionList,
} from "./use-stored-session-list"

export const useSessionState = (accountId?: number) => {
    const signedIn = accountId !== undefined
    const guest = useStoredSessionList(
        signedIn ? null : "cubench:session:guest",
        isGuestSolve,
    )
    const members = useStoredSessionList(
        signedIn ? `cubench:session:account:${accountId}` : null,
        isSolveId,
    )
    const queryClient = useQueryClient()
    const options = api.getSolvesQueryOptions(accountId)
    const hasMembers = signedIn && members.items.length > 0
    const history = useQuery({ ...options, enabled: hasMembers })
    const solves = useMemo(() => {
        if (!signedIn) return guest.items
        const ids = new Set(members.items)
        return history.data?.filter((solve) => ids.has(solve.id)) ?? []
    }, [signedIn, guest.items, members.items, history.data])
    const updateHistory = async (change: (rows: Solve[]) => Solve[]) => {
        const { queryKey } = options
        await queryClient.cancelQueries({ queryKey })
        // Never seed the full account history with just this session's rows.
        const history = queryClient.setQueryData(
            queryKey,
            (rows) => rows && change(rows),
        )
        if (!history) void queryClient.invalidateQueries({ queryKey })
    }

    const save = async (input: SolveInput) => {
        if (signedIn) {
            const solve = await api.createSolve(input)
            members.update((ids) => [
                solve.id,
                ...ids.filter((id) => id !== solve.id),
            ])
            await updateHistory((rows) => [
                solve,
                ...rows.filter((row) => row.id !== solve.id),
            ])
        } else {
            guest.update((rows) => [
                { ...input, created_at: input.recorded_at },
                ...rows,
            ])
        }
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
            if (signedIn) {
                const updated = await api.updatePenalty(solve.id, penalty)
                await updateHistory((rows) =>
                    rows.map((row) => (row.id === solve.id ? updated : row)),
                )
            } else {
                guest.update((rows) =>
                    rows.map((item) =>
                        item.id === solve.id ? { ...item, penalty } : item,
                    ),
                )
            }
        },
    })
    const remove = useMutation({
        mutationFn: async (solve: Solve) => {
            if (signedIn) {
                await api.deleteSolve(solve.id)
                members.update((ids) => ids.filter((id) => id !== solve.id))
                await updateHistory((rows) =>
                    rows.filter((row) => row.id !== solve.id),
                )
            } else {
                guest.update((rows) =>
                    rows.filter((item) => item.id !== solve.id),
                )
            }
        },
    })
    return {
        solves,
        save,
        clear: () => (signedIn ? members : guest).update(() => []),
        historyStatus:
            hasMembers && !history.data
                ? history.error
                    ? `Could not load session solves: ${history.error.message}`
                    : "loading session solves..."
                : undefined,
        onPenalty: (solve: Solve, selected: Penalty) =>
            edit.mutate({ solve, selected }),
        onDelete: remove.mutate,
        pending: edit.isPending || remove.isPending,
        error: edit.error ?? remove.error ?? guest.error ?? members.error,
        dismissError: () => {
            guest.dismissError()
            members.dismissError()
            edit.reset()
            remove.reset()
        },
    }
}

export const usePracticeSession = () =>
    useOutletContext<ReturnType<typeof useSessionState>>()
