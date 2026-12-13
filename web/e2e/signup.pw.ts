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

test("a taken username can be corrected without creating another sign-in", async ({
    page,
    authAccounts,
}) => {
    const user = account(1, "solver", false)
    authAccounts.push(user)
    await page.route("**/api/auth/profile", (route) => {
        if (route.request().method() === "GET")
            return route.fulfill({ json: null })
        return route.request().postDataJSON().username === user.profile.username
            ? route.fulfill({ status: 201, json: user.profile })
            : route.fulfill({
                  status: 409,
                  json: { detail: "Username is already taken" },
              })
    })
    await page.route("**/api/solves", (route) => route.fulfill({ json: [] }))
    await signUp(page, user.email, "taken")
    await expect(page.getByRole("alert")).toHaveText(
        "Username is already taken",
    )
    await page
        .getByLabel("username", { exact: true })
        .fill(user.profile.username)
    await page.getByRole("button", { name: "finish setup" }).click()
    await expect(page).toHaveURL(/\/account$/)
})
