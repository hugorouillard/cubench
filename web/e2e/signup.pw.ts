import type { Page } from "@playwright/test"
import { account, expect, test } from "./auth-fixture"

const signUp = async (page: Page, email: string, username: string) => {
    await page.goto("/login")
    const form = page.getByRole("region", { name: "create account" })
    await form.getByLabel("username", { exact: true }).fill(username)
    await form.getByLabel("email", { exact: true }).fill(email)
    await form.getByLabel("confirm email").fill(email)
    await form.getByLabel("password", { exact: true }).fill("fixture-password")
    await form.getByLabel("confirm password").fill("fixture-password")
    await form.getByRole("button", { name: "create account" }).click()
}

test("signup opens the account with a verification reminder even if the first email fails", async ({
    page,
    authAccounts,
}) => {
    const user = account(1, "solver", false)
    authAccounts.push(user)
    await page.route("**/api/auth/username-availability", (route) =>
        route.fulfill({ status: 204 }),
    )
    await page.route("**/api/auth/profile", async (route) => {
        if (route.request().method() === "GET")
            return route.fulfill({ json: null })
        expect(route.request().headers().authorization).toBe(
            `Bearer ${user.token}`,
        )
        expect(route.request().postDataJSON()).toEqual({
            username: user.profile.username,
        })
        await route.fulfill({ status: 201, json: user.profile })
    })
    await page.route("**/api/solves", (route) => route.fulfill({ json: [] }))
    let emails = 0
    await page.route("**/accounts:sendOobCode?*", (route) => {
        expect(route.request().postDataJSON().requestType).toBe("VERIFY_EMAIL")
        emails++
        return emails === 1
            ? route.fulfill({
                  status: 400,
                  json: { error: { message: "TOO_MANY_ATTEMPTS_TRY_LATER" } },
              })
            : route.fulfill({ json: {} })
    })
    await signUp(page, user.email, user.profile.username)
    await expect(page).toHaveURL(/\/account$/)
    await expect(
        page.getByRole("heading", { name: user.profile.username }),
    ).toBeVisible()
    const notice = page.getByRole("region", { name: "Email verification" })
    await expect(
        page.getByRole("main").locator(":scope > :first-child"),
    ).toHaveAccessibleName("Email verification")
    await expect(
        notice.getByText("Your email address is still not verified"),
    ).toBeVisible()
    await expect.poll(() => emails).toBe(1)
    await notice
        .getByRole("button", { name: "resend verification email" })
        .click()
    await expect(notice.getByRole("status")).toHaveText(
        "Verification email sent.",
    )
    expect(emails).toBe(2)

    user.emailVerified = true
    await page.evaluate(() => window.dispatchEvent(new Event("focus")))
    await expect(notice).toBeHidden()
    await expect(page).toHaveURL(/\/account$/)
})

for (const timing of ["before", "during"] as const) {
    test(`a username taken ${timing} signup shows an inline error and allows a retry`, async ({
        page,
        authAccounts,
    }) => {
        const user = account(1, "solver", false)
        authAccounts.push(user)
        const taken = {
            status: 409,
            json: { detail: "Username is already taken" },
        }
        await page.route("**/api/auth/username-availability", (route) =>
            route.fulfill(
                timing === "before" &&
                    route.request().postDataJSON().username === "taken"
                    ? taken
                    : { status: 204 },
            ),
        )
        await page.route("**/api/auth/profile", (route) => {
            if (route.request().method() === "GET")
                return route.fulfill({ json: null })
            return route.fulfill(
                route.request().postDataJSON().username === "taken"
                    ? taken
                    : { status: 201, json: user.profile },
            )
        })
        await page.route("**/api/solves", (route) =>
            route.fulfill({ json: [] }),
        )
        let signups = 0
        let rollbacks = 0
        let emails = 0
        await page.route("**/accounts:signUp?*", (route) => {
            signups++
            return route.fallback()
        })
        await page.route("**/accounts:delete?*", (route) => {
            expect(route.request().postDataJSON().idToken).toBe(user.token)
            rollbacks++
            return route.fulfill({ json: {} })
        })
        await page.route("**/accounts:sendOobCode?*", (route) => {
            emails++
            return route.fulfill({ json: {} })
        })

        await signUp(page, user.email, "taken")
        const form = page.getByRole("region", { name: "create account" })
        await expect(form.getByRole("alert")).toHaveText(
            "Username is already taken",
        )
        await expect(page).toHaveURL(/\/login$/)
        expect(signups).toBe(timing === "before" ? 0 : 1)
        expect(rollbacks).toBe(signups)
        expect(emails).toBe(0)

        await form
            .getByLabel("username", { exact: true })
            .fill(user.profile.username)
        await form.getByRole("button", { name: "create account" }).click()
        await expect(page).toHaveURL(/\/account$/)
        await expect.poll(() => emails).toBe(1)
    })
}
