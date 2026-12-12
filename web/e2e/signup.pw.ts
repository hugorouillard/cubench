import { account, expect, test } from "./auth-fixture"

test("email signup opens the account before inbox verification", async ({
    page,
    authAccounts,
}) => {
    const user = account(1, "solver", false)
    authAccounts.push(user)
    await page.route("**/api/auth/profile", (route) =>
        route.fulfill({
            body: JSON.stringify(
                route.request().method() === "POST" ? user.profile : null,
            ),
            contentType: "application/json",
        }),
    )
    await page.route("**/api/solves", (route) => route.fulfill({ json: [] }))
    let emails = 0
    await page.route("**/accounts:sendOobCode?*", (route) => {
        emails++
        return route.fulfill({ json: {} })
    })
    await page.goto("/login")
    const form = page.getByRole("region", { name: "create account" })
    await form.getByLabel("email", { exact: true }).fill(user.email)
    await form.getByLabel("confirm email").fill(user.email)
    await form.getByLabel("password", { exact: true }).fill("fixture-password")
    await form.getByLabel("confirm password").fill("fixture-password")
    await form.getByRole("button", { name: "create account" }).click()
    await page
        .getByLabel("username", { exact: true })
        .fill(user.profile.username)
    await page.getByRole("button", { name: "finish setup" }).click()
    const resend = page.getByRole("button", {
        name: "resend verification email",
    })
    await expect(resend).toBeVisible()
    await expect.poll(() => emails).toBe(1)
    await resend.click()
    await expect(page.getByText("Verification email sent.")).toBeVisible()
    expect(emails).toBe(2)
})
