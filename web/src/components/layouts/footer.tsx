import type { IconDefinition } from "@fortawesome/fontawesome-svg-core"
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome"
import { faDiscord } from "free-brands-svg-icons-v5"
import {
    faCode,
    faCodeBranch,
    faEnvelope,
    faFileContract,
    faLock,
    faPalette,
    faShieldAlt,
} from "free-solid-svg-icons-v5"

declare const __CUBENCH_VERSION__: string

const repo = "https://github.com/hugorouillard/cubench"
const contact = "mailto:rouillard.hugo1@gmail.com"

export const Footer = () => (
    <footer className="flex flex-wrap items-end justify-between gap-4 text-xs text-muted group-has-data-focused:hidden">
        <nav
            className="grid grid-cols-3 gap-x-4 gap-y-1 sm:flex sm:flex-wrap"
            aria-label="Footer"
        >
            {(
                [
                    ["contact", faEnvelope, contact],
                    ["github", faCode, repo],
                    ["discord", faDiscord],
                    ["terms", faFileContract],
                    [
                        "security",
                        faShieldAlt,
                        `${contact}?subject=Cubench%20security`,
                    ],
                    ["privacy", faLock],
                ] as const
            ).map(([name, icon, href]) => (
                <a
                    key={name}
                    href={href}
                    target={href === repo ? "_blank" : undefined}
                    rel={href === repo ? "noreferrer" : undefined}
                    aria-disabled={!href || undefined}
                    title={href ? undefined : "Coming soon"}
                    className="flex items-center gap-1.5 py-1 aria-disabled:cursor-default not-aria-disabled:hover:text-ink"
                >
                    <FontAwesomeIcon icon={icon as IconDefinition} fixedWidth />
                    {name}
                </a>
            ))}
        </nav>
        <div className="flex flex-wrap gap-x-4">
            <label className="flex items-center gap-1.5 hover:text-ink">
                <FontAwesomeIcon icon={faPalette as IconDefinition} />
                <select
                    aria-label="Theme"
                    className="appearance-none bg-page py-1"
                    defaultValue={document.documentElement.dataset.theme}
                    onChange={(event) => {
                        document.documentElement.dataset.theme =
                            event.target.value
                    }}
                >
                    <option value="catppuccin-mocha">catppuccin / mocha</option>
                    <option value="serika-dark">serika dark</option>
                    <option value="original">original</option>
                </select>
            </label>
            <a
                className="flex items-center gap-1.5 py-1 hover:text-ink"
                href={`${repo}/commits/master`}
                target="_blank"
                rel="noreferrer"
                aria-label={`Cubench version ${__CUBENCH_VERSION__}`}
            >
                <FontAwesomeIcon icon={faCodeBranch as IconDefinition} />
                {__CUBENCH_VERSION__}
            </a>
        </div>
    </footer>
)
