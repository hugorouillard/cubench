import { randomScrambleForEvent } from "cubing/scramble"
import { useEffect, useState } from "react"

export const useScramble = () => {
    const [index, setIndex] = useState(0)
    const [scramble, setScramble] = useState("")
    const [error, setError] = useState("")
    // biome-ignore lint/correctness/useExhaustiveDependencies: Generate a new scramble on each request.
    useEffect(() => {
        let cancelled = false
        randomScrambleForEvent("333")
            .then((result) => {
                if (!cancelled) setScramble(result.toString())
            })
            .catch(() => {
                if (!cancelled)
                    setError("Could not generate scramble. Click to try again.")
            })
        return () => {
            cancelled = true
        }
    }, [index])
    const next = () => {
        setScramble("")
        setError("")
        setIndex((i) => i + 1)
    }
    return { scramble, error, next }
}
