import { expect, type Page, test } from "@playwright/test"
import type { Solve } from "../src/types"

const account = {
    id: 1,
    username: "solver",
    display_name: "Solver",
    bio: "",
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
    await context.route("**/api/auth/session", (route) =>
        route.fulfill({ status: 401 }),
    )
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
    await page.route("**/api/auth/session", (route) =>
        route.fulfill({ status: 401 }),
    )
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
}) => {
    let signedIn = false
    await page.route("**/api/auth/session", (route) =>
        route.fulfill(signedIn ? { json: account } : { status: 401 }),
    )
    await page.route("**/api/auth/login", (route) => {
        signedIn = true
        return route.fulfill({ json: account })
    })
    await page.route("**/api/auth/logout", (route) => {
        signedIn = false
        return route.fulfill({ status: 204 })
    })
    await page.route("**/api/solves", (route) => {
        expect(signedIn).toBe(true)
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
    await expect(page.getByTitle("Show actions for solve 1")).toBeVisible()
    await page.getByRole("link", { name: "Sign In" }).click()
    const login = page.getByRole("region", { name: "sign in" })
    await login.getByLabel("username").fill("solver")
    await login.getByLabel("password").fill("password")
    await login.getByRole("button", { name: "sign in" }).click()
    await expect(
        page.getByRole("heading", { name: "Solver", exact: true }),
    ).toBeVisible()
    await page.getByRole("link", { name: "Timer" }).click()
    await expect(page.getByText("your solves will appear here.")).toBeVisible()
    await page.getByRole("button", { name: "Account menu for Solver" }).hover()
    await page.getByRole("button", { name: "sign out" }).click()
    await page.getByRole("link", { name: "Timer" }).click()
    await expect(first).toContainText("DNF")
    page.once("dialog", (dialog) => dialog.accept())
    await page.getByRole("button", { name: "Clear times" }).click()
    await page.reload()
    await expect(page.getByText("your solves will appear here.")).toBeVisible()
})

test("a returning account sees current session rows, and clearing leaves saved history intact", async ({
    page,
}) => {
    const olderSolve: Solve = {
        id: "older",
        duration_ms: 12_340,
        penalty: "none",
        scramble: "R U",
        created_at: account.created_at,
        recorded_at: account.created_at,
    }
    const history: Solve[] = [olderSolve]
    let identity = account
    await page.route("**/api/auth/session", (route) =>
        route.fulfill({ json: identity }),
    )
    await page.route("**/api/solves", (route) => {
        if (route.request().method() === "POST") {
            const input = route.request().postDataJSON()
            const solve = { ...input, created_at: input.recorded_at }
            history.unshift(solve)
            return route.fulfill({ status: 201, json: solve })
        }
        return route.fulfill({
            json: identity.id === account.id ? history : [],
        })
    })
    await page.goto("/")
    await finishSolve(page)
    await finishSolve(page, 2)
    expect(
        await page.evaluate(() =>
            JSON.parse(
                localStorage.getItem("cubench:session:account:1") ?? "null",
            ),
        ),
    ).toEqual([history[0].id, history[1].id])
    // One session solve was edited and the other deleted on another device.
    history[0].penalty = "dnf"
    history.splice(1, 1)
    identity = { ...account, id: 2, display_name: "Second solver" }
    await page.reload()
    await expect(page.getByText("your solves will appear here.")).toBeVisible()
    identity = account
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
    await page.getByRole("button", { name: "Account menu for Solver" }).click()
    const rows = page
        .getByRole("region", { name: "recent solves" })
        .locator("tbody tr")
    await expect(rows).toHaveCount(2)
    await page.reload()
    await expect(rows).toHaveCount(2)
})

test("signing out closes the dashboard; the next account sees only its own history", async ({
    page,
}) => {
    const next = { ...account, id: 2, display_name: "Second solver" }
    let identity: typeof account | null = account
    await page.route("**/api/auth/session", (route) =>
        route.fulfill(identity ? { json: identity } : { status: 401 }),
    )
    await page.route("**/api/auth/logout", (route) => {
        identity = null
        return route.fulfill({ status: 204 })
    })
    await page.route("**/api/auth/login", (route) => {
        identity = next
        return route.fulfill({ json: next })
    })
    await page.route("**/api/solves", (route) =>
        route.fulfill({
            json:
                identity?.id === account.id
                    ? [
                          {
                              id: "first",
                              duration_ms: 12340,
                              penalty: "none",
                              scramble: "R U",
                              created_at: account.created_at,
                              recorded_at: account.created_at,
                          },
                      ]
                    : [],
        }),
    )
    await page.goto("/account")
    const recent = page.getByRole("region", { name: "recent solves" })
    await expect(recent.getByText("12.34")).toBeVisible()
    await page.getByRole("button", { name: "Account menu for Solver" }).hover()
    await page.getByRole("button", { name: "sign out" }).click()
    await expect(page).toHaveURL(/\/login$/)
    const login = page.getByRole("region", { name: "sign in" })
    await login.getByLabel("username").fill("second")
    await login.getByLabel("password").fill("password")
    await login.getByRole("button", { name: "sign in" }).click()
    await expect(
        page.getByRole("heading", { name: "Second solver", exact: true }),
    ).toBeVisible()
    await expect(recent.getByText(/No solves yet/)).toBeVisible()
})
