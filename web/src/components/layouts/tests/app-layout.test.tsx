/** @vitest-environment jsdom */
import { act, cleanup, render, screen } from "@testing-library/react"
import { createMemoryRouter, Outlet } from "react-router"
import { RouterProvider } from "react-router/dom"
import { afterEach, beforeEach, expect, it, vi } from "vitest"
import { Loading } from "../../ui/loading"
import { AppLayout } from "../app-layout"

vi.mock("../header/header", () => ({ Header: () => <header>header</header> }))
vi.mock("../footer", () => ({ Footer: () => <footer>footer</footer> }))

beforeEach(() => vi.useFakeTimers())
afterEach(() => {
    cleanup()
    vi.useRealTimers()
})

function deferred() {
    let resolve!: (value: null) => void
    const promise = new Promise<null>((done) => {
        resolve = done
    })
    return { promise, resolve: () => resolve(null) }
}

function setup(initialEntry = "/") {
    const first = deferred()
    const second = deferred()
    const router = createMemoryRouter(
        [
            {
                element: (
                    <AppLayout>
                        <Outlet />
                    </AppLayout>
                ),
                HydrateFallback: Loading,
                children: [
                    { path: "/", element: <p>current page</p> },
                    {
                        path: "/first",
                        loader: () => first.promise,
                        element: <p>first page</p>,
                    },
                    {
                        path: "/second",
                        loader: () => second.promise,
                        element: <p>second page</p>,
                    },
                ],
            },
        ],
        { initialEntries: [initialEntry] },
    )
    render(<RouterProvider router={router} />)
    return { router, first, second }
}

it("keeps the current page visible and skips loading for fast navigation", async () => {
    const { router, first } = setup()
    await act(async () => {
        void router.navigate("/first")
    })
    act(() => vi.advanceTimersByTime(499))

    expect(screen.getByText("current page")).toBeTruthy()
    expect(screen.queryByRole("status")).toBeNull()

    await act(async () => first.resolve())
    act(() => vi.advanceTimersByTime(1000))
    expect(screen.getByText("first page")).toBeTruthy()
    expect(screen.queryByRole("status")).toBeNull()
})

it("replaces only the content after 500 ms and reveals the destination immediately", async () => {
    const { router, first } = setup()
    await act(async () => {
        void router.navigate("/first")
    })
    act(() => vi.advanceTimersByTime(500))

    expect(screen.getByRole("status").textContent).toBe("loading...")
    expect(screen.queryByText("current page")).toBeNull()
    expect(screen.getByRole("banner")).toBeTruthy()
    expect(screen.getByRole("contentinfo")).toBeTruthy()

    await act(async () => first.resolve())
    expect(screen.getByText("first page")).toBeTruthy()
    expect(screen.queryByRole("status")).toBeNull()
})

it.each([300, 500])(
    "keeps the elapsed wait when navigation is superseded after %i ms",
    async (elapsed) => {
        const { router, first, second } = setup()
        await act(async () => {
            void router.navigate("/first")
        })
        act(() => vi.advanceTimersByTime(elapsed))
        await act(async () => {
            void router.navigate("/second")
        })
        await act(async () => first.resolve())

        if (elapsed < 500) {
            act(() => vi.advanceTimersByTime(499 - elapsed))
            expect(screen.getByText("current page")).toBeTruthy()
            expect(screen.queryByRole("status")).toBeNull()
            act(() => vi.advanceTimersByTime(1))
        }
        expect(screen.getByRole("status")).toBeTruthy()
        await act(async () => second.resolve())
        expect(screen.getByText("second page")).toBeTruthy()
        expect(screen.queryByRole("status")).toBeNull()
    },
)

it("cancels the delay when navigation returns to the current page", async () => {
    const { router, first } = setup()
    await act(async () => {
        void router.navigate("/first")
    })
    act(() => vi.advanceTimersByTime(300))
    await act(async () => {
        await router.navigate("/")
    })
    await act(async () => first.resolve())
    act(() => vi.advanceTimersByTime(1000))

    expect(screen.getByText("current page")).toBeTruthy()
    expect(screen.queryByRole("status")).toBeNull()
})

it("starts a fresh delay after a previous navigation has completed", async () => {
    const { router, first, second } = setup()
    await act(async () => {
        void router.navigate("/first")
    })
    act(() => vi.advanceTimersByTime(500))
    await act(async () => first.resolve())

    await act(async () => {
        void router.navigate("/second")
    })
    act(() => vi.advanceTimersByTime(499))
    expect(screen.getByText("first page")).toBeTruthy()
    expect(screen.queryByRole("status")).toBeNull()

    act(() => vi.advanceTimersByTime(1))
    expect(screen.getByRole("status")).toBeTruthy()
    await act(async () => second.resolve())
    expect(screen.getByText("second page")).toBeTruthy()
})

it("shows the initial route fallback without waiting 500 ms", async () => {
    const { first } = setup("/first")
    expect(screen.getByRole("status")).toBeTruthy()
    await act(async () => first.resolve())
    expect(screen.getByText("first page")).toBeTruthy()
    expect(screen.queryByRole("status")).toBeNull()
})
