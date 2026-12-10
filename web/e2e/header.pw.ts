import { expect, test } from "@playwright/test"

test("Versus is discoverable next to Timer but does not leave practice", async ({
    page,
}) => {
    await page.route("**/api/auth/session", (route) =>
        route.fulfill({ status: 401 }),
    )
    await page.goto("/")
    const nav = page.getByRole("navigation", { name: "Main views" })
    await nav.getByRole("link", { name: "Timer" }).focus()
    await page.keyboard.press("Tab")
    const versus = nav.getByRole("button", { name: "Versus" })
    await expect(versus).toBeFocused()
    await expect(versus).toBeDisabled()
    await expect(versus).toHaveAccessibleDescription("Versus (coming soon)")
    await page.keyboard.press("Enter")
    await expect(page).toHaveURL(/\/$/)
    await nav.getByRole("link", { name: "Sign In" }).click()
    await expect(page).toHaveURL(/\/login$/)
})
