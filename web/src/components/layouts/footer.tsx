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
import "./footer.css"

declare const __CUBENCH_VERSION__: string

export const Footer = () => {
    return (
        <footer className="site-footer site-footer--timer page-width focus-chrome">
            <nav className="footer-links" aria-label="Footer">
                <a
                    className="footer-link"
                    href="mailto:rouillard.hugo1@gmail.com"
                >
                    <FontAwesomeIcon
                        className="app-icon"
                        icon={faEnvelope as IconDefinition}
                        fixedWidth
                        aria-hidden="true"
                    />
                    <span>contact</span>
                </a>
                <a
                    className="footer-link"
                    href="https://github.com/hugorouillard/cubench"
                    target="_blank"
                    rel="noreferrer"
                >
                    <FontAwesomeIcon
                        className="app-icon"
                        icon={faCode as IconDefinition}
                        fixedWidth
                        aria-hidden="true"
                    />
                    <span>github</span>
                </a>
                <span
                    className="footer-link"
                    aria-disabled="true"
                    title="Coming soon"
                >
                    <FontAwesomeIcon
                        className="app-icon"
                        icon={faDiscord as IconDefinition}
                        fixedWidth
                        aria-hidden="true"
                    />
                    <span>discord</span>
                </span>
                <span
                    className="footer-link"
                    aria-disabled="true"
                    title="Coming soon"
                >
                    <FontAwesomeIcon
                        className="app-icon"
                        icon={faFileContract as IconDefinition}
                        fixedWidth
                        aria-hidden="true"
                    />
                    <span>terms</span>
                </span>
                <a
                    className="footer-link"
                    href="mailto:rouillard.hugo1@gmail.com?subject=Cubench%20security"
                >
                    <FontAwesomeIcon
                        className="app-icon"
                        icon={faShieldAlt as IconDefinition}
                        fixedWidth
                        aria-hidden="true"
                    />
                    <span>security</span>
                </a>
                <span
                    className="footer-link"
                    aria-disabled="true"
                    title="Coming soon"
                >
                    <FontAwesomeIcon
                        className="app-icon"
                        icon={faLock as IconDefinition}
                        fixedWidth
                        aria-hidden="true"
                    />
                    <span>privacy</span>
                </span>
            </nav>
            <div className="footer-controls">
                <label className="footer-theme" title="Theme">
                    <FontAwesomeIcon
                        className="app-icon"
                        icon={faPalette as IconDefinition}
                        fixedWidth
                        aria-hidden="true"
                    />
                    <span className="sr-only">Theme</span>
                    <select
                        defaultValue={document.documentElement.dataset.theme}
                        onChange={(event) => {
                            document.documentElement.dataset.theme =
                                event.target.value
                        }}
                    >
                        <option value="catppuccin-mocha">
                            catppuccin / mocha
                        </option>
                        <option value="serika-dark">serika dark</option>
                        <option value="original">original</option>
                    </select>
                </label>
                <a
                    className="footer-version"
                    href="https://github.com/hugorouillard/cubench/commits/master"
                    target="_blank"
                    rel="noreferrer"
                    aria-label={`Cubench version ${__CUBENCH_VERSION__}`}
                >
                    <FontAwesomeIcon
                        className="app-icon"
                        icon={faCodeBranch as IconDefinition}
                        fixedWidth
                        aria-hidden="true"
                    />
                    <span>{__CUBENCH_VERSION__}</span>
                </a>
            </div>
        </footer>
    )
}
