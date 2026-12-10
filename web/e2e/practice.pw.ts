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

test("after closing mobile settings Space starts inspection, even with hide timer on", async ({
    page,
}) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.route("**/api/auth/session", (route) =>
        route.fulfill({ status: 401 }),
    )
    await page.goto("/")
    await expect(page.getByTitle("Generate another scramble")).toBeEnabled()
    await page.getByRole("button", { name: "practice settings" }).click()
    const dialog = page.getByRole("dialog")
    await dialog.getByRole("button", { name: "hide timer" }).click()
    await dialog.getByRole("button", { name: "inspection" }).click()
    await dialog
        .getByRole("button", { name: "close", exact: true })
        .last()
        .click()
    await page.keyboard.press("Space")
    await expect(
        page.locator("[data-phase=inspection] .timer-readout"),
    ).toHaveCSS("opacity", "1")
    await page.keyboard.down("Space")
    await expect(page.locator("[data-phase=inspection-ready]")).toBeVisible()
    await page.keyboard.up("Space")
    await expect(page.locator("[data-phase=running] .timer-readout")).toHaveCSS(
        "opacity",
        "0",
    )
    await expect(
        page.getByRole("link", { name: "Cubench home" }).getByText("cubench"),
    ).toBeVisible()
})
