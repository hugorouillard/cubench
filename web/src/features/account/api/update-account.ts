import { authenticatedRequest } from "../../../lib/authenticated-request"
import type { AccountDetails, AccountInput } from "../../../types"

export const updateAccount = (uid: string, input: AccountInput) =>
    authenticatedRequest<AccountDetails>(uid, "/api/account", {
        method: "PATCH",
        body: JSON.stringify(input),
    })
