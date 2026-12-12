import type { Page } from "@playwright/test"
import type { Solve } from "../src/types"
import { account, expect, signIn, signOut, test } from "./auth-fixture"

const olderSolve: Solve = {
    id: "older",
    duration_ms: 12_340,
    penalty: "none",
    scramble: "R U",
    recorded_at: "2026-01-01T00:00:00Z",
    created_at: "2026-01-01T00:00:00Z",
}

const finishSolve = async (page: Page, number = 1) => {
    await expect(page.getByTitle("Generate another scramble")).toBeEnabled()
    await page.keyboard.down("Space")
    await expect(page.locator("[data-phase=ready]")).toBeVisible()
    await page.keyboard.up("Space")
    await page.keyboard.press("Space")
    await expect(
        page.getByTitle(`Show actions for solve ${number}`),
    ).toBeVisible()
}

test("a guest can close the timer, return in a fresh tab, and delete a restored solve", async ({
    page,
    context,
}) => {
    await page.goto("/")
    await finishSolve(page)
    await page.close()

    const next = await context.newPage()
    await next.goto("/")
    await next.getByTitle("Show actions for solve 1").click()
    next.once("dialog", (dialog) => dialog.accept())
    await next.getByLabel("Delete solve 1").click()
    await next.reload()
    await expect(next.getByText("your solves will appear here.")).toBeVisible()
})

test("a guest can keep timing if browser storage is full", async ({ page }) => {
    await page.addInitScript(() => {
        Storage.prototype.setItem = () => {
            throw new DOMException("Storage full", "QuotaExceededError")
        }
    })
    await page.goto("/")
    await finishSolve(page)
    await expect(page.getByRole("alert")).toContainText(
        "Session changes may be lost on reload",
    )
    await finishSolve(page, 2)
})

test("a guest session survives reload and sign-out without being imported on sign-in", async ({
    page,
    authAccounts,
}) => {
    const user = account(1, "solver")
    authAccounts.push(user)
    await page.route("**/api/solves", (route) => {
        expect(route.request().method()).toBe("GET")
        return route.fulfill({ json: [] })
    })
    await page.goto("/")
    await finishSolve(page)
    const first = page.getByTitle("Show actions for solve 1")
    await first.click()
    await page.getByLabel("Toggle DNF penalty for solve 1").click()
    await page.reload()
    await expect(first).toContainText("DNF")
    await page.getByRole("link", { name: "Sign In" }).click()
    await page.getByRole("link", { name: "Timer" }).click()
    await expect(first).toBeVisible()
    await signIn(page, user)
    await page.getByRole("link", { name: "Timer" }).click()
    await expect(page.getByText("your solves will appear here.")).toBeVisible()
    await signOut(page, user)
    await expect(first).toContainText("DNF")
    page.once("dialog", (dialog) => dialog.accept())
    await page.getByRole("button", { name: "Clear times" }).click()
    await page.reload()
    await expect(page.getByText("your solves will appear here.")).toBeVisible()
})

test("a returning account sees current session rows, and clearing leaves saved history intact", async ({
    page,
    authAccounts,
}) => {
    const user = account(1, "solver")
    const other = account(2, "second")
    authAccounts.push(user, other)
    const history = [olderSolve]
    await page.route("**/api/solves", (route) => {
        if (
            route.request().headers().authorization !== `Bearer ${user.token}`
        ) {
            return route.fulfill({ json: [] })
        }
        if (route.request().method() === "POST") {
            const input = route.request().postDataJSON()
            const solve = { ...input, created_at: input.recorded_at }
            history.unshift(solve)
            return route.fulfill({ status: 201, json: solve })
        }
        return route.fulfill({ json: history })
    })
    await signIn(page, user)
    await page.getByRole("link", { name: "Timer" }).click()
    await finishSolve(page)
    await finishSolve(page, 2)
    expect(history).toHaveLength(3)
    expect(
        await page.evaluate(
            (id) =>
                JSON.parse(
                    localStorage.getItem(`cubench:session:account:${id}`) ??
                        "null",
                ),
            user.profile.id,
        ),
    ).toEqual([history[0].id, history[1].id])
    // One session solve was edited and the other deleted on another device.
    history[0].penalty = "dnf"
    history.splice(1, 1)

    await signOut(page, user)
    await signIn(page, other)
    await page.getByRole("link", { name: "Timer" }).click()
    await expect(page.getByText("your solves will appear here.")).toBeVisible()
    await signOut(page, other)
    await signIn(page, user)
    await page.getByRole("link", { name: "Timer" }).click()
    await expect(page).toHaveURL(/\/$/)
    await page.reload()
    await expect(page.getByTitle("1 solve", { exact: true })).toBeVisible()
    await expect(page.getByTitle("Show actions for solve 1")).toContainText(
        "DNF",
    )
    page.once("dialog", (dialog) => dialog.accept())
    await page.getByRole("button", { name: "Clear times" }).click()
    await expect(page.getByText("your solves will appear here.")).toBeVisible()
    await page.reload()
    await expect(page.getByText("your solves will appear here.")).toBeVisible()
    await page
        .getByRole("button", {
            name: `Account menu for ${user.profile.username}`,
        })
        .click()
    const rows = page
        .getByRole("region", { name: "recent solves" })
        .locator("tbody tr")
    await expect(rows).toHaveCount(2)
    await page.reload()
    await expect(rows).toHaveCount(2)
})

test("signing out closes the dashboard; the next account sees only its own history", async ({
    page,
    authAccounts,
}) => {
    const first = account(1, "solver")
    const second = account(2, "second")
    authAccounts.push(first, second)
    await page.route("**/api/solves", (route) =>
        route.fulfill({
            json:
                route.request().headers().authorization ===
                `Bearer ${first.token}`
                    ? [olderSolve]
                    : [],
        }),
    )
    await signIn(page, first)
    const recent = page.getByRole("region", { name: "recent solves" })
    await expect(recent.getByText("12.34")).toBeVisible()
    await signOut(page, first)
    await expect(page).toHaveURL(/\/login$/)
    await signIn(page, second)
    await expect(recent.getByText(/No solves yet/)).toBeVisible()
})
