# Design System Strategy: The Scholarly Atelier

## 1. Overview & Creative North Star
The Creative North Star for this system is **"The Scholarly Atelier."** Unlike a standard SaaS dashboard, this system treats the digital interface as a curated study space—one that balances the high-performance capabilities of AI with the timeless, quiet focus of a physical library. 

To break the "template" look, we move away from rigid, boxed grids. Instead, we utilize **intentional asymmetry** and **tonal depth**. Elements are not merely placed on a screen; they are "laid out" like fine stationery on a cream-colored desk. We achieve a premium editorial feel by prioritizing expansive negative space (breathing room) and using high-contrast typography scales that guide the eye through information without the need for heavy visual anchors.

## 2. Colors & Surface Logic
The palette moves beyond flat hex codes to a functional hierarchy of "Surface Tiers."

*   **Primary Accent (`primary` #4648d4):** Used sparingly to denote intelligence and action.
*   **The "No-Line" Rule:** Designers are strictly prohibited from using 1px solid borders for sectioning. Boundaries must be defined solely through background shifts. For example, a global navigation sidebar should use `surface-container-low` (#f4f3f0) against a `surface` (#faf9f6) main content area.
*   **Surface Hierarchy & Nesting:** Treat the UI as physical layers of paper.
    *   **Level 0 (Base):** `surface` (#faf9f6) – The desk.
    *   **Level 1 (Sections):** `surface-container` (#efeeeb) – Inset workspace.
    *   **Level 2 (Cards):** `surface-container-lowest` (#ffffff) – The active document.
*   **The "Glass & Gradient" Rule:** To provide visual "soul," primary CTAs should not be flat indigo. Use a subtle linear gradient (Top-Left to Bottom-Right) transitioning from `primary` (#4648d4) to `primary-container` (#6063ee). Floating panels (like AI chat bubbles) should utilize backdrop-blur (12px) with a semi-transparent `surface` fill to feel integrated into the environment.

## 3. Typography: Editorial Authority
We use **Inter** not as a system font, but as a typographic tool for hierarchy.

*   **Display & Headline (`display-md` 2.75rem / `headline-sm` 1.5rem):** Set with tight tracking (-0.02em) to create a bold, authoritative "academic paper" header feel.
*   **The Question Style (`title-md` 1.125rem / 20px):** Questions are the heart of learning. They should be set in `on-surface` (#1a1c1a) with increased line-height (1.6) to ensure they feel approachable yet serious.
*   **Body & Label (`body-lg` 1rem / `label-md` 0.75rem):** Body text must never be pure black. Use `on-surface-variant` (#464554) to reduce eye strain during long study sessions. Labels use `secondary` (#575992) for a sophisticated, meta-data appearance.

## 4. Elevation & Depth: Tonal Layering
Traditional drop shadows are largely replaced by **Tonal Layering**.

*   **The Layering Principle:** Depth is achieved by "stacking." A white card (`surface-container-lowest`) sitting on a cream background (`surface`) creates a natural, soft lift.
*   **Ambient Shadows:** For floating elements (Modals, Hovered Cards), use an ultra-diffused shadow: `0 8px 32px rgba(26, 28, 26, 0.04)`. The shadow color is a tinted version of `on-surface`, never a neutral gray, to mimic natural light.
*   **The "Ghost Border" Fallback:** If a container requires a boundary (e.g., in a high-density data table), use a "Ghost Border": `outline-variant` (#c7c4d7) at **15% opacity**. High-contrast, 100% opaque borders are strictly forbidden.
*   **Glassmorphism:** Use for persistent UI elements (Top navigation bars). Apply `surface` at 80% opacity with a `blur(16px)` to allow content to "peek" through as the user scrolls, maintaining a sense of place.

## 5. Components
All primitives follow the **12px (Cards) and 10px (Buttons)** radius rule to maintain a "soft-academic" geometry.

*   **Buttons:**
    *   *Primary:* Indigo gradient, white text, 10px radius. No border.
    *   *Secondary:* `surface-container-high` (#e9e8e5) background with `primary` text.
    *   *Tertiary:* Ghost style. Text only, with a `surface-variant` background shift on hover.
*   **Cards:** Forbid the use of divider lines. Separate header and body using a vertical spacing of `spacing-6` (1.5rem). If content must be separated, use a subtle background shift to `surface-container-low`.
*   **Input Fields:** Use `surface-container-lowest` (#ffffff) with a 2px bottom-only highlight in `primary` when focused. Forgo the four-sided box to keep the layout feeling "open."
*   **Academic Progress Chips:** Small, pill-shaped (`radius-full`). Use `secondary-container` (#bdbefe) for background and `on-secondary-container` (#494b83) for text.
*   **AI Insight Panels:** A custom component for this platform. Use a subtle `tertiary-container` (#b55d00) tint at 5% opacity to differentiate "AI-generated" content from standard curriculum.

## 6. Do's and Don'ts

### Do:
*   **Embrace Asymmetry:** Align headers to the left while pushing meta-data or AI actions to the right to create a sophisticated, editorial rhythm.
*   **Use White Space as a Separator:** Use the `spacing-12` (3rem) token between major sections instead of horizontal rules.
*   **Prioritize Readability:** Ensure all "Question" typography has ample line-height (1.6x) to facilitate deep focus.

### Don't:
*   **Don't Use 1px Solid Dividers:** They clutter the "Scholarly Atelier" feel. Use tonal shifts or whitespace.
*   **Don't Over-Gamify:** Avoid bright, neon "Level Up" badges. Use refined `secondary` and `tertiary` tokens to celebrate progress with dignity.
*   **Don't Use Pure Black (#000):** It is too harsh for an AI learning environment. Always use `on-surface` (#1a1c1a) for maximum professional polish.