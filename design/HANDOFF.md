# Portfolio app — UI handoff for Claude Code

This folder holds the source of the screens designed in Claude Design. Use it as the **spec** to rebuild the UI in this repo's own stack. Don't ship the `.dc.html` files as they are.

## How the design files work

Each screen is one `.dc.html` file, an HTML template plus a small logic class. Its format is close to React:

| In `.dc.html` | Means | React equivalent |
|---|---|---|
| `{{ name }}` | value from `renderVals()` | `{name}` |
| `<sc-if value="{{x}}">` | conditional block | `{x && (...)}` |
| `<sc-for list="{{items}}" as="t">` | loop | `items.map(t => ...)` |
| `onClick="{{fn}}"` | event handler | `onClick={fn}` |
| `<dc-import name="Main" theme="dark">` | child component with props | `<Main theme="dark" />` |
| `class Component extends DCLogic` + `renderVals()` | state and derived values | component body / hooks |
| `<a href="Home.dc.html">` | link to another screen | router link |

`<script src="./support.js">`, `<x-dc>` and `<helmet>` belong to the design tool's runtime. Ignore them.

## File map

| File | What it is |
|---|---|
| `screens/Main.dc.html` | **Auth screen.** All the logic lives here: Sign In / Sign Up slider, email → Generate OTP → OTP entry → done, Google button, theme toggle, live left panel. Props: `theme` (light/dark), `mode` (signin/signup), `step` (email/otp/done). |
| `screens/SignIn-Dark`, `SignUp-Light`, `SignUp-Dark`, `OTP-Light`, `OTP-Dark` | Thin wrappers that show `Main` with different props. They're state previews, not separate screens. |
| `screens/Home.dc.html` | **Home / Dashboard.** Top bar (logo, 4 tabs, theme toggle, user menu) plus dashboard body. Props: `theme`, `tab` (dashboard/insights/news/portfolio). |
| `screens/Home-Dark.dc.html` | Wrapper: Home in dark mode. |
| `screens/canvas.json` | Canvas layout and the spec notes (see `notes`). |
| `styles/theme-and-auth.css` | **Design tokens** (CSS variables for light and dark), animations, focus styles, breakpoints. |
| `styles/home.css` | Top bar, tab, menu and table hover states, plus dashboard breakpoints. |

## Design tokens

Theme is set with `data-theme="light|dark"` on the root `.pf` element. All colours are CSS variables:

| Token | Light | Dark | Use |
|---|---|---|---|
| `--bg` | #F6F8F7 | #0B1115 | page background |
| `--panel` | #FFFFFF | #0E151A | top bar, form panel |
| `--hero` | #E9F0ED | #111C22 | auth left panel |
| `--card` | #FFFFFF | #16222A | cards |
| `--line` | #D6DEDA | #27353F | borders, dividers |
| `--fg` | #0E1A16 | #E8EEF1 | text |
| `--muted` | #55646C | #9AAAB4 | secondary text |
| `--accent` | #0B7A54 | #34D399 | primary, active tab, gains |
| `--accent-fg` | #FFFFFF | #052E1F | text on accent |
| `--accent-soft` | #D4ECE2 | #123A2E | active tab and chip fill |
| `--seg` / `--thumb` | #E7ECEA / #FFF | #18232B / #26353F | segmented control, hovers |
| `--danger`, `--down` | #B42318 | #FF8A80 | errors, losses |
| `--c2` `--c3` `--c4` | #3D6FD9 #B7791F #8A979E | #7FA7FF #F0B860 #5D6C75 | chart series (MF, debt, gold) |

- **Type:** Space Grotesk 600 for headings and big numbers; Inter 400–700 for UI; `font-variant-numeric: tabular-nums` on figures.
- **Sizes:** body 15px; h1 30–32px; KPI 28px; hero value 40px.
- **Radius:** 12px buttons and inputs; 14–20px cards; 999px pills and avatars.
- **Controls:** 44–48px tall (touch targets ≥ 44px).
- **Currency:** `₹` with `toLocaleString('en-IN')` grouping.

## Behaviour to keep

**Auth**
- The Sign In / Sign Up slider thumb slides in 320 ms. Switching resets to the email step.
- Generate OTP validates the email (shows an inline error), shows "Sending code…", then opens the 6-digit OTP step with a 30 s resend countdown and "Change email".
- OTP input is numeric only, max 6 digits, with `autocomplete="one-time-code"`.
- Google button: "Sign in with Google" / "Sign up with Google".

**Theme**
- The toggle switches light/dark live on every screen.
- Persist the choice in the real app; the design doesn't.

**Home top bar**
- Order, left to right: logo + app name → Dashboard · AI Insights · News · Portfolio Manager → theme toggle → divider → user (avatar with initials if there's no photo, name, chevron).
- The user menu holds name/email, Settings and Sign out. It closes on outside click, and the chevron rotates when open.

**Live data**
- Charts, net worth, prices and the ticker update every 1.5 s from a random walk. Replace this with the real data feed.

**Responsive**
- Auth: below 900 px the form comes first.
- Home: KPIs go to 2 columns below 1100 px and 1 column below 560 px. Below 820 px the tabs get their own scrollable row and the user name hides.

**Accessibility**
- Use real `<button>`, `<label>`, `<input>` elements, `aria-pressed` on toggles, `aria-current="page"` on the active tab, and `aria-label` on icon buttons.
- Honour `prefers-reduced-motion`.

## Placeholders to replace

- `[APP NAME]`
- User "Aarav Sharma" / aarav@example.com
- All holdings and figures (sample data; the companies are fictional)
- News cards (`[Headline…]`)
- The "Codes expire after 10 minutes" footer line
- AI insight text

## Suggested prompt for Claude Code

> Read `HANDOFF.md` and the files in `screens/` and `styles/`. Rebuild the Auth screen (`Main.dc.html`) and Home screen (`Home.dc.html`) as components in this project's stack. Use the tokens in `styles/theme-and-auth.css` as CSS variables or theme config, a theme provider for light/dark, and keep the behaviour listed in HANDOFF.md. Mock the live data behind an interface I can swap for a real API.
