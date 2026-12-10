import { request } from "../../../lib/api-client"
import type { AccountDetails, AccountInput } from "../../../types"

export const updateAccount = (input: AccountInput) =>
    request<AccountDetails>("/api/account", {
        method: "PATCH",
        body: JSON.stringify(input),
    })
