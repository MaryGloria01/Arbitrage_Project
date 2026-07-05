# Arbitra — Crypto Arbitrage System (Concept Website)

A premium, light-themed presentation website for the **Development of a High-Speed, Secure,
Automated and Decentralized Crypto Arbitrage System** concept, plus a **simulated live
monitoring dashboard** demo.

## Pages

| Page | Description |
|---|---|
| `index.html` | Landing page — background, problem, arbitrage models, features, architecture, performance targets, security, automation/decentralization, roadmap and tech stack, all drawn from the project concept note. |
| `dashboard.html` | Simulated monitoring dashboard — live price matrix across venues, detected opportunities, executed trades, cumulative profit chart and system health. **All data is randomly generated in the browser**; no real market data, exchanges or funds are involved. |

## Design

- **Theme:** light editorial — warm ivory paper, deep emerald primary, champagne-gold details
- **Type:** Fraunces (display serif) + Inter (UI sans), via Google Fonts
- **Stack:** static HTML/CSS/vanilla JS — no build step, no frameworks
- Responsive, keyboard-accessible, respects `prefers-reduced-motion`

## Structure

```
├── index.html          # landing page
├── dashboard.html      # simulated dashboard demo
├── css/
│   ├── style.css       # design system + landing page styles
│   └── dashboard.css   # dashboard styles
├── js/
│   ├── main.js         # nav, scroll reveals, count-up stats, price ticker
│   └── dashboard.js    # market simulation engine + SVG profit chart
└── assets/
    └── favicon.svg
```

## Running locally

No build step — open `index.html` directly in a browser, or serve the folder:

```bash
npx serve .
```

## Disclaimer

This is a **concept project**. Nothing here is investment advice, and the dashboard shows
simulated data only. The proposed system is designed around compliance: AML requirements,
exchange rules and internal governance approval for all sensitive operations.
