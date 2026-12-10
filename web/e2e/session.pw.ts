import { expect, type Page, test } from "@playwright/test"
import type { Solve } from "../src/types"

const account = {
    id: 1,
    username: "solver",
    display_name: "Solver",
    bio: "",
    created_at: "2026-01-01T00:00:00Z",
}
const finishSolve = async (page: Page) => {
    await expect(page.getByTitle("Generate another scramble")).toBeEnabled()
    await page.keyboard.down("Space")
    await expect(page.locator("[data-phase=ready]")).toBeVisible()
    await page.keyboard.up("Space")
    await page.keyboard.press("Space")
    await expect(page.getByTitle("Show actions for solve 1")).toBeVisible()
}

test("a guest session lasts across navigation but is not imported on sign-in", async ({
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
    await page.route("**/api/solves", (route) => {
        expect(route.request().method()).toBe("GET")
        return route.fulfill({ json: [] })
    })
    await page.goto("/")
    await finishSolve(page)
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
})

test("clear affects the session, not the signed-in account's history", async ({
    page,
}) => {
    const history: Solve[] = []
    await page.route("**/api/auth/session", (route) =>
        route.fulfill({ json: account }),
    )
    await page.route("**/api/solves", (route) => {
        if (route.request().method() === "POST") {
            const input = route.request().postDataJSON()
            const solve = { ...input, created_at: input.recorded_at }
            history.push(solve)
            return route.fulfill({ status: 201, json: solve })
        }
        return route.fulfill({ json: history })
    })
    await page.goto("/")
    await finishSolve(page)
    page.once("dialog", (dialog) => dialog.accept())
    await page.getByRole("button", { name: "Clear times" }).click()
    await expect(page.getByText("your solves will appear here.")).toBeVisible()
    await page.getByRole("button", { name: "Account menu for Solver" }).click()
    const rows = page
        .getByRole("region", { name: "recent solves" })
        .locator("tbody tr")
    await expect(rows).toHaveCount(1)
    await page.reload()
    await expect(rows).toHaveCount(1)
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
