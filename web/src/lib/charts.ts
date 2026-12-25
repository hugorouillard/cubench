import {
    CategoryScale,
    Chart as ChartJS,
    type ChartOptions,
    LinearScale,
    LineController,
    LineElement,
    PointElement,
    type Tick,
    Tooltip,
} from "chart.js"
import { useSyncExternalStore } from "react"

ChartJS.register(
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    LineController,
    Tooltip,
)
ChartJS.defaults.font.family = getComputedStyle(
    document.documentElement,
).fontFamily

const root = document.documentElement

function subscribeToTheme(redraw: () => void) {
    const observer = new MutationObserver(redraw)
    observer.observe(root, { attributeFilter: ["data-theme"] })
    return () => observer.disconnect()
}

export function useChartColors() {
    useSyncExternalStore(subscribeToTheme, () => root.dataset.theme)
    const style = getComputedStyle(root)
    const color = (name: string) =>
        style.getPropertyValue(`--color-${name}`).trim()
    return {
        background: color("page"),
        main: color("accent"),
        text: color("ink"),
        muted: color("muted"),
        surface: color("surface"),
        error: color("error"),
        line: color("line"),
    }
}

type ChartColors = ReturnType<typeof useChartColors>

export function getLineChartOptions(): ChartOptions<"line"> {
    return {
        responsive: true,
        maintainAspectRatio: false,
        animation: false,
        normalized: true,
        plugins: { legend: { display: false } },
    }
}

export function formatTimeAxisTick(
    value: number | string,
    _index: number,
    ticks: Tick[],
): string {
    const valueMs = Number(value)
    const tickValues = ticks.map((tick) => tick.value)
    const allTicksOnStep = (stepMs: number) =>
        tickValues.every(
            (tickMs) =>
                Math.abs(tickMs - Math.round(tickMs / stepMs) * stepMs) < 0.001,
        )
    // Show only the precision needed to represent every tick on this axis.
    const decimals = allTicksOnStep(1_000) ? 0 : allTicksOnStep(100) ? 1 : 2

    const roundedSeconds =
        Math.round(Math.abs(valueMs) / (1_000 / 10 ** decimals)) /
        10 ** decimals
    const minutes = Math.floor(roundedSeconds / 60)
    const seconds = roundedSeconds - minutes * 60
    const secondText = seconds.toFixed(decimals)
    const time =
        minutes > 0
            ? `${minutes}:${secondText.padStart(decimals ? decimals + 3 : 2, "0")}`
            : secondText
    return valueMs < 0 ? `-${time}` : time
}

export function getTooltipOptions(colors: ChartColors) {
    return {
        displayColors: false,
        backgroundColor: colors.surface,
        titleColor: colors.text,
        bodyColor: colors.muted,
        borderColor: colors.line,
        borderWidth: 1,
    }
}
