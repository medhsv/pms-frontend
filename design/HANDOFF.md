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
| `screens/Loader.dc.html` | **Loader.** Full-screen loading screen shown after sign-in and on first load, before Home. Props: `theme`, `loop` (design-only demo restart). |
| `screens/Loader-Dark.dc.html` | Wrapper: Loader in dark mode. |
| `screens/Portfolio.dc.html` | **Portfolio Manager.** Same top bar as Home, asset-class sidebar, class-filtered summary cards and table, and a per-class Add panel. All class data (columns, sample rows, KPIs, input methods and fields) is one config object in `data()`. Props: `theme`, `assetClass` (all/stocks/mf/etf/bonds/fd/retire/gold/realestate/cash), `panel` (Add panel open). |
| `screens/Portfolio-FD-Dark.dc.html` | Wrapper: Portfolio Manager, Fixed deposits, dark, panel open. |
| `screens/Portfolio-Overview.dc.html` | Wrapper: Portfolio Manager, All assets view. |
| `screens/canvas.json` | Canvas layout and the spec notes (see `notes`). |
| `styles/theme-and-auth.css` | **Design tokens** (CSS variables for light and dark), animations, focus styles, breakpoints. |
| `styles/home.css` | Top bar, tab, menu and table hover states, plus dashboard breakpoints. |
| `styles/loader.css` | Loader animations: line draw, spinning ring, logo pulse, progress-bar fill; reduced-motion overrides. |
| `styles/portfolio.css` | Portfolio Manager: sidebar item, class-card and method hover states; table cell rules; Add-panel slide-in; breakpoints (sidebar → chip row under 900 px, one-column form under 560 px). |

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

**Loader**
- Fills the whole viewport (`min-height: 100vh; width: 100%`), centred, with no top bar. Uses the same theme tokens and `data-theme`.
- From top to bottom: a 132px ring (track in `--line`, a spinning 90° arc in `--accent`, 1.2 s per turn) around a 76px logo mark that pulses (scale 1→1.05, 1.8 s) while its chart line redraws (stroke-dash draw, 1.8 s loop); then `[APP NAME]` (Space Grotesk 700, 32px); then a status line (16px, `--muted`); then a 280 × 6px progress bar (`--seg` track, `--accent` fill) with the % below it; then a small lock line at the bottom.
- The status line fades between steps at 25/50/75/100%: "Securing your session…" → "Fetching your holdings…" → "Updating live prices…" → "Building your dashboard…" → "All set".
- In the app, drive progress from real load steps (session check, holdings fetch, prices, render), not a timer. Then route to `/home`.
- Accessibility: `role="status"`, `aria-live="polite"`, `aria-busy` while loading, and the bar has `role="progressbar"` with `aria-valuenow`. Under reduced motion, there's no spin or pulse and the line is shown complete.
- "Secure, encrypted connection" is placeholder copy. Keep it only if it's accurate.

**Portfolio Manager**
- **Layout:** the top bar from Home (Portfolio Manager tab active). Below it is a `flex-wrap` row: a 272px sidebar (`--panel` background, right border) and the main content (`flex: 999 1 560px`).
- **Sidebar:** the header shows "Asset classes", the total value (Space Grotesk 22px) and "Total across 9 classes". Under it, **All assets**, then three labelled groups (11px uppercase `--muted` labels):
  - Market-linked: Stocks, Mutual funds, ETFs, Bonds
  - Fixed income & retirement: Fixed deposits, EPF · PPF · NPS
  - Other assets: Gold, Real estate, Cash & savings

  Each item is 44px tall with an icon, a label and a short value on the right. The active item is an `--accent-soft` pill with `--accent` text and `aria-current="page"`.
- **Selecting a class filters the whole page to it:**
  - breadcrumb "Portfolio Manager / {class}", H1, one-line description and an **Add {class}** primary button
  - 4 KPI cards specific to the class
  - a holdings table whose columns depend on the class
- **Add panel** (`flex: 1 1 340px; max-width: 440px`, slides in from the right):
  - Title, a help line and a close button.
  - A segmented **method switch**, shown only when the class has more than one method.
  - Then that method's form in a 2-column grid (some fields span both columns), then a primary submit and Cancel.
  - File fields are dashed drop zones that show the chosen file name.
- **Methods and fields by class** (see `data()` in `Portfolio.dc.html` for exact labels and options):

| Class | Methods | Key fields |
|---|---|---|
| Stocks | Broker tradebook · Demat CAS · Add manually | broker, file, account · depository, month, PDF, password · symbol, exchange, buy/sell, date, qty, price, charges |
| Mutual funds | Import CAS · Add manually · Add SIP | CAMS/KFintech, period, PDF, password, account · fund, folio, txn type, date, amount, units, NAV · fund, folio, amount, SIP date, start, step-up |
| ETFs | Broker tradebook · Add manually | as Stocks |
| Bonds | Add manually · Import CSV | name/ISIN, type, units, face value, price, coupon, frequency, maturity, purchase date |
| Fixed deposits | Add manually | bank, type, principal, rate, compounding, start, tenure, on-maturity action, FD number |
| EPF · PPF · NPS | EPF · PPF · NPS | UAN, balance, as-of, contributions, passbook · bank/PO, account, opened on, balance, FY deposit · PRAN, tier, choice, balance, statement |
| Gold | Physical · Sovereign Gold Bond · Digital gold | description, purity, grams, date, price, making charges · series, units, issue price, issue date, held in · provider, grams, avg price, date |
| Real estate | Add property | name, type, city, purchase date/price, current estimate, loan, rent |
| Cash & savings | Add account | name, type, bank, balance, as-of, rate, emergency-fund flag |

- **All assets** shows the summary cards (net worth and three group totals), then a grid of class cards (`minmax(240px, 1fr)`). Each card has an icon, a name, its % share, its value, a share bar and a count, and clicking one selects that class. This view has no Add panel.
- **Responsive:** below 900px the sidebar becomes a horizontally scrolling chip row above the content, with group labels, values and the header hidden. Below 560px the form goes to one column.
- **Data:** everything shown is sample data, including the fictional names and the `[City]`, `[Series]` and `[LIVE RATE]` placeholders. In the app, the class list and totals come from holdings grouped by asset class, and each method posts to the matching ingestion endpoint. Import methods should go through the import wizard flow (preview → duplicates → confirm).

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
