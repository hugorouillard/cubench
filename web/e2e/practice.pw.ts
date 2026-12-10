import { expect, test } from "@playwright/test"

test("running centers the clock without hiding the brand", async ({ page }) => {
    await page.route("**/api/auth/session", (route) =>
        route.fulfill({ status: 401 }),
    )
    await page.goto("/")
    await expect(page.getByTitle("Generate another scramble")).toBeEnabled()
    await page.keyboard.down("Space")
    await expect(page.locator("[data-phase=ready]")).toBeVisible()
    await page.keyboard.up("Space")

    const clock = page.locator("[data-phase=running] .timer-readout")
    await expect(clock).toBeVisible()
    await expect(page.getByRole("heading", { name: "history" })).toBeHidden()
    await expect(
        page.getByRole("link", { name: "Cubench home" }).getByText("cubench"),
    ).toBeVisible()
    const offset = await clock.evaluate((node) => {
        const box = node.getBoundingClientRect()
        return Math.max(
            Math.abs(box.x + box.width / 2 - innerWidth / 2),
            Math.abs(box.y + box.height / 2 - innerHeight / 2),
        )
    })
    expect(offset).toBeLessThan(1)
    await page.keyboard.press("Space")
    await expect(page.getByTitle("Show actions for solve 1")).toBeVisible()
})
