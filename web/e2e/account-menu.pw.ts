import { expect, test } from "@playwright/test"

test.beforeEach(async ({ page }) => {
    await page.route("**/api/auth/session", (route) =>
        route.fulfill({
            json: {
                id: 1,
                username: "solver",
                display_name: "Solver",
                bio: "",
                created_at: "2026-01-01T00:00:00Z",
            },
        }),
    )
    await page.route("**/api/solves", (route) => route.fulfill({ json: [] }))
    await page.goto("/")
})

test("hover exposes User stats as a direct link to the dashboard", async ({
    page,
}) => {
    await page.getByRole("button", { name: "Account menu for Solver" }).hover()
    const menu = page.getByRole("group", { name: "Account actions" })
    await expect(menu.getByRole("button", { name: "Sign out" })).toBeVisible()
    await menu.getByRole("link", { name: "User stats" }).click()
    await expect(page).toHaveURL(/\/account$/)
    await expect(menu).toBeHidden()
})

test("keyboard users can discover the profile placeholder and dismiss the menu", async ({
    page,
}) => {
    const identity = page.getByRole("button", {
        name: "Account menu for Solver",
    })
    await expect(identity).toBeVisible()
    await page.getByRole("button", { name: "Options" }).focus()
    await page.keyboard.press("Tab")
    await expect(identity).toBeFocused()
    await page.keyboard.press("Tab")
    await expect(page.getByRole("link", { name: "User stats" })).toBeFocused()
    await page.keyboard.press("Tab")
    const profile = page.getByRole("button", { name: "Public profile" })
    await expect(profile).toBeFocused()
    await expect(profile).toBeDisabled()
    await expect(profile).toHaveAccessibleDescription(
        "Public profile (coming soon)",
    )
    await page.keyboard.press("Enter")
    await expect(page).toHaveURL(/\/$/)
    await page.keyboard.press("Escape")
    await expect(identity).toBeFocused()
    await expect(identity).toHaveAttribute("aria-expanded", "false")
})

test.describe("on touch", () => {
    test.use({
        hasTouch: true,
        isMobile: true,
        viewport: { width: 390, height: 844 },
    })

    test("tap toggles the menu without navigating until User stats is chosen", async ({
        page,
    }) => {
        const identity = page.getByRole("button", {
            name: "Account menu for Solver",
        })
        const stats = page.getByRole("link", { name: "User stats" })
        await identity.tap()
        await expect(stats).toBeVisible()
        await expect(page).toHaveURL(/\/$/)
        await identity.tap()
        await expect(stats).toBeHidden()
        await identity.tap()
        await stats.tap()
        await expect(page).toHaveURL(/\/account$/)
    })
})
