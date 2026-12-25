import { account, expect, signIn, test } from "./auth-fixture"

test("editing a profile returns focus without widening a narrow dashboard", async ({
    page,
    authAccounts,
}) => {
    await page.setViewportSize({ width: 320, height: 568 })
    const user = account(1, "solver")
    authAccounts.push(user)
    const now = new Date().toISOString()
    await page.route("**/api/solves", (route) =>
        route.fulfill({
            json: [
                {
                    id: "first",
                    duration_ms: 12340,
                    penalty: "none",
                    scramble: "R U",
                    recorded_at: now,
                    created_at: now,
                },
            ],
        }),
    )
    await page.route("**/api/account", (route) =>
        route.fulfill({
            json: { ...user.profile, ...route.request().postDataJSON() },
        }),
    )
    await signIn(page, user)
    const edit = page.getByRole("button", { name: "Edit account" })
    await edit.click()
    const field = page.getByLabel("display name")
    await expect(field).toBeFocused()
    const name = "a".repeat(40)
    await field.fill(name)
    await page.getByRole("button", { name: "save account" }).click()
    await expect(edit).toBeFocused()
    await expect(page.getByRole("heading", { name })).toBeVisible()
    await expect(
        page.getByRole("cell", { name: "12.34", exact: true }),
    ).toBeVisible()
    expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(320)
})
