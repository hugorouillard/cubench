import { request } from "../../../lib/api-client"
import type { Account, LoginInput, RegistrationInput } from "../../../types"

export const register = (input: RegistrationInput) =>
    request<Account>("/api/auth/register", {
        method: "POST",
        body: JSON.stringify(input),
    })
export const login = (input: LoginInput) =>
    request<Account>("/api/auth/login", {
        method: "POST",
        body: JSON.stringify(input),
    })
export const logout = () =>
    request<void>("/api/auth/logout", { method: "POST" })
