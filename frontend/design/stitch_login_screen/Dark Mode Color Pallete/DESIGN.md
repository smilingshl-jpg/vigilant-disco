# Design System Strategy: The Nocturnal Archive

## 1. Overview & Creative North Star: "The Digital Curator"
This design system is not a mere "dark mode" toggle; it is a sophisticated, high-contrast editorial environment designed for deep focus and scholarly rigor. The Creative North Star is **"The Digital Curator."** 

We are moving away from the "app-like" rigidity of standard Material Design toward a layout that feels like a rare, leather-bound volume illuminated by a single lamp. We break the "template" look through **intentional asymmetry**—large display typography offset against expansive negative space—and **tonal depth** that replaces traditional borders with a hierarchy of light and shadow. The goal is an interface that feels quiet, authoritative, and bespoke.

---

## 2. Colors & The Surface Philosophy
The palette utilizes a deep, atmospheric navy (`#0b1326`) as its foundation, allowing the indigo accents to vibrate with intellectual energy without causing eye strain.

### The "No-Line" Rule
**Explicit Instruction:** Designers are prohibited from using 1px solid borders to define sections. Layout boundaries must be achieved through background color shifts or subtle tonal transitions.
*   **Surface:** `#0b1326` (The base "canvas")
*   **Surface Container Low:** `#131b2e` (Secondary content areas)
*   **Surface Container High:** `#222a3d` (Primary interactive cards)

### Surface Hierarchy & Nesting
Treat the UI as a series of physical layers. To define importance, nest containers by shifting through the `surface-container` tiers. 
*   *Example:* A `surface-container-highest` (`#2d3449`) search bar should sit atop a `surface-container-low` (`#131b2e`) navigation rail. This creates "soft" edges that feel integrated rather than "pasted on."

### The "Glass & Gradient" Rule
To elevate the experience, use **Glassmorphism** for floating elements (like popovers or sticky headers). Use `surface-container` colors at 70% opacity with a `24px` backdrop blur. 
*   **Signature Textures:** Apply a subtle linear gradient to main CTAs (Primary `#c0c1ff` to Primary Container `#8083ff`) at a 135° angle to provide a "lit from within" glow.

---

## 3. Typography: Editorial Authority
We pair the high-fashion elegance of **Newsreader** (Serif) with the utilitarian clarity of **Work Sans** (Sans-Serif).

*   **Display (Newsreader):** Use `display-lg` (3.5rem) and `display-md` (2.75rem) for hero titles. This provides the "Scholarly Atelier" soul. Use these with generous leading and occasional italicization for emphasis.
*   **Headlines (Newsreader):** `headline-md` (1.75rem) should be used for section headers to maintain the editorial feel.
*   **Body (Work Sans):** `body-lg` (1rem) is the workhorse. In this dark theme, ensure we use `on-surface` (`#dae2fd`) for maximum readability against the deep navy.
*   **Labels (Work Sans):** Use `label-md` (0.75rem) in `on-surface-variant` (`#c7c4d7`) for metadata, ensuring it recedes visually to let the text thrive.

---

## 4. Elevation & Depth: Tonal Layering
Traditional drop shadows are too "digital" for this system. We use **Tonal Layering** to convey hierarchy.

*   **The Layering Principle:** Instead of a shadow, place a `surface-container-lowest` (`#060e20`) card inside a `surface-container-low` section. The "dip" in brightness creates a natural sense of depth.
*   **Ambient Shadows:** If an element must float (e.g., a modal), use a shadow with a `32px` blur, `0px` offset, and `8%` opacity. The shadow color must be a tinted version of the background (`#000000` is forbidden; use a dark indigo-tinted shadow).
*   **The "Ghost Border" Fallback:** For accessibility in complex data views, use the **Ghost Border**: `outline-variant` (`#464554`) at 15% opacity. It should be barely felt, only sensed.

---

## 5. Components

### Buttons
*   **Primary:** A solid fill of `primary` (`#c0c1ff`) with `on-primary` (`#1000a9`) text. Use `rounded-md` (0.375rem).
*   **Secondary:** An "Invisible" button. No background, no border. Use `primary` text with an underline that only appears on hover.
*   **Tertiary:** `surface-container-high` background with `on-surface` text.

### Cards & Lists
*   **Forbid Dividers:** Do not use line separators. Use `spacing-6` (2rem) of vertical white space or a subtle shift from `surface` to `surface-container-low`.
*   **Card Styling:** Use `rounded-xl` (0.75rem) for a premium, architectural feel.

### Input Fields
*   **The "Understated" Input:** Use `surface-container-highest` as the fill. No bottom border. On focus, the background transitions slightly lighter, and the label (`label-sm`) shifts to the `primary` indigo color.

### Signature Component: The "Scholarly Sidebar"
A persistent navigation or metadata rail using `surface-container-lowest` with a `newsreader` italic header. This anchors the page and reinforces the "Atelier" personality.

---

## 6. Do's and Don'ts

### Do:
*   **Do** embrace extreme white space. A scholarly document needs room to breathe. Use `spacing-16` (5.5rem) between major sections.
*   **Do** use `tertiary` (`#ffb783`) sparingly as a highlight color for critical notifications or "Save" actions. It provides a warm contrast to the cool navy.
*   **Do** ensure all text hits a minimum 7:1 contrast ratio for long-form reading comfort.

### Don't:
*   **Don't** use 100% white (`#ffffff`) for text. It causes "halation" (vibration) on dark backgrounds. Use the `on-surface` (`#dae2fd`) token.
*   **Don't** use standard `rounded-full` pills for everything. Stick to `rounded-md` or `none` for a more structured, editorial aesthetic.
*   **Don't** use "pure" black. Always maintain the deep indigo tint of the `background` (`#0b1326`) to keep the "Atelier" richness.