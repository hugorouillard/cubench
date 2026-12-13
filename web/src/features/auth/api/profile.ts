import { authenticatedRequest } from "../../../lib/authenticated-request"
import type { Account } from "../../../types"

export const getProfile = (uid: string, signal: AbortSignal) =>
    authenticatedRequest<Account | null>(uid, "/api/auth/profile", { signal })

export const createProfile = (uid: string, username: string) =>
    authenticatedRequest<Account>(uid, "/api/auth/profile", {
        method: "POST",
        body: JSON.stringify({ username }),
        signal: AbortSignal.timeout(10_000),
    })
