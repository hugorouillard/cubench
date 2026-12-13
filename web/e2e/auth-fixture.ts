import { test as base, expect, type Page } from "@playwright/test"

export { expect }

const testPassword = "fixture-password"

export const account = (id: number, username: string, emailVerified = true) => {
    const now = Math.floor(Date.now() / 1000)
    const payload = btoa(
        JSON.stringify({
            sub: username,
            iat: now,
            exp: now + 3600,
            auth_time: now,
            email_verified: emailVerified,
            firebase: { sign_in_provider: "password" },
        }),
    )
    return {
        profile: {
            id,
            username,
            display_name: username,
            bio: "",
            created_at: "2026-01-01T00:00:00Z",
        },
        emailVerified,
        email: `${username}@example.test`,
        token: `e30.${payload}.fixture`,
    }
}

type TestAccount = ReturnType<typeof account>

export const test = base.extend<{ authAccounts: TestAccount[] }>({
    authAccounts: [
        async ({ context }, use) => {
            const accounts: TestAccount[] = []
            await context.route("**/api/auth/config", (route) =>
                route.fulfill({
                    json: {
                        projectId: "cubench-test",
                        apiKey: "fixture-key",
                        authDomain: "cubench-test.firebaseapp.com",
                    },
                }),
            )
            await context.route(
                "https://identitytoolkit.googleapis.com/v1/accounts:*",
                (route) => {
                    const { email, idToken } = route.request().postDataJSON()
                    const user = accounts.find(
                        (user) =>
                            user.email === email || user.token === idToken,
                    )
                    if (!user)
                        return route.fulfill({
                            status: 400,
                            json: {
                                error: { message: "INVALID_LOGIN_CREDENTIALS" },
                            },
                        })
                    const localId = user.profile.username
                    if (idToken)
                        return route.fulfill({
                            json: {
                                users: [
                                    {
                                        localId,
                                        email: user.email,
                                        emailVerified: user.emailVerified,
                                        providerUserInfo: [
                                            {
                                                providerId: "password",
                                                rawId: user.email,
                                            },
                                        ],
                                    },
                                ],
                            },
                        })
                    return route.fulfill({
                        json: {
                            localId,
                            idToken: user.token,
                            refreshToken: "fixture",
                            expiresIn: "3600",
                        },
                    })
                },
            )
            await context.route("**/api/auth/profile", (route) => {
                const user = accounts.find(
                    (user) =>
                        route.request().headers().authorization ===
                        `Bearer ${user.token}`,
                )
                return user
                    ? route.fulfill({ json: user.profile })
                    : route.fulfill({ status: 401 })
            })
            await use(accounts)
        },
        { auto: true },
    ],
})

export const signIn = async (page: Page, user: TestAccount) => {
    await page.goto("/login")
    const login = page.getByRole("region", { name: "sign in" })
    await login.getByLabel("email", { exact: true }).fill(user.email)
    await login.getByLabel("password", { exact: true }).fill(testPassword)
    await login.getByRole("button", { name: "sign in", exact: true }).click()
    await expect(
        page.getByRole("heading", { name: user.profile.username, exact: true }),
    ).toBeVisible()
}

export const signOut = async (page: Page, user: TestAccount) => {
    await page
        .getByRole("button", {
            name: `Account menu for ${user.profile.username}`,
        })
        .hover()
    await page.getByRole("button", { name: "Sign out" }).click()
}
