import { useRef, useState } from "react"
import type { Solve } from "../types"

export const isSolveId = (value: unknown): value is string =>
    typeof value === "string"

export const isGuestSolve = (value: unknown): value is Solve => {
    if (!value || typeof value !== "object") return false
    const solve = value as Partial<Solve>
    return (
        isSolveId(solve.id) &&
        typeof solve.duration_ms === "number" &&
        (solve.penalty === "none" ||
            solve.penalty === "plus2" ||
            solve.penalty === "dnf") &&
        typeof solve.scramble === "string" &&
        typeof solve.recorded_at === "string" &&
        typeof solve.created_at === "string"
    )
}

type ItemCheck<T> = (value: unknown) => value is T

function readList<T>(key: string | null, isItem: ItemCheck<T>): T[] {
    if (key === null) return []
    try {
        const raw = localStorage.getItem(key)
        const parsed: unknown = raw && JSON.parse(raw)
        return Array.isArray(parsed) ? parsed.filter(isItem) : []
    } catch {
        return []
    }
}

// The session outlet remounts on identity changes; a null key is inactive.
export const useStoredSessionList = <T>(
    key: string | null,
    isItem: ItemCheck<T>,
) => {
    const [items, setItems] = useState(() => readList(key, isItem))
    const [error, setError] = useState<Error | null>(null)
    const memoryOnly = useRef<T[] | null>(null)

    const update = (change: (current: T[]) => T[]) => {
        if (key === null) return
        const next = change(memoryOnly.current ?? readList(key, isItem))
        try {
            if (next.length) localStorage.setItem(key, JSON.stringify(next))
            else localStorage.removeItem(key)
            memoryOnly.current = null
            setError(null)
        } catch {
            memoryOnly.current = next
            setError(
                new Error(
                    "Could not save this session in your browser. Session changes may be lost on reload.",
                ),
            )
        }
        setItems(next)
    }
    return { items, update, error, dismissError: () => setError(null) }
}
