# Wafra · From a dashboard mock-up to a personal ledger

I wanted a reviewer to be able to answer one question in either language. **Which transactions explain my spending this month?**

The previous prototype grouped all available entries under a monthly heading. On a 390 px viewport its main content measured 752 px across. A simulated card number and a licensing claim made the scope unclear. I replaced these with a dated sample, a local personal ledger and explicit labels.

## Design decisions

A rising sun, engraved contour lines and the loop of the Arabic letter و carry the emerald and gold identity across the wordmark and wallet. The overview keeps the current wallet balance separate from the selected month's net. The last five entries sit beside category totals. On a phone the layout collapses to a single column above a bottom navigation bar. Selecting a category opens its entries.

![Arabic spending trends](media/insights.png)

## Engineering decisions

- Store amounts in integer hundredths. Accept up to two decimals. Compute totals per wallet and calendar period. Exclude both legs of a transfer from spending and income.
- Generate monthly entries from the original occurrence date. A January 31 entry falls on the last day of February. Deleted occurrences stay skipped. Recurrences are applied when the ledger opens or changes.
- Use session storage for the demo and local storage for an explicitly separate personal ledger. Compare revisions before saving. Use Web Locks on supporting browsers. On a conflict, preserve the stored version and request a reload.
- Store savings as allocations. They do not duplicate cash outflows. The user enters an actual received amount when recording foreign exchange.
- Supply a table of chart values, a keyboard-operable category list and native modal dialogs. Disable motion when requested.
- Keep optional remote rates behind an explicit action. Do not send transaction details to a model provider or an automation server.

## Verification

The local browser suite checks five tabs in two languages at 320, 375, 390, 768, 1024 and 1440 px. It covers expense creation, editing and deletion, receipt printing, CSV search and export, internal moves, goal contributions, backup validation, local restore and erasure. It runs selected axe checks in Chromium. Automated results do not establish full accessibility conformance.

On the same Windows development machine with the GitHub Pages base path, the main JavaScript file changed from about 646 kB to 311 kB before compression and from 200 kB to 102 kB after gzip. These are bundle sizes, not page-speed measurements. The workspace and optional cloud client load separately.

## Boundaries

This is an independent project with synthetic examples. Local persistence is suitable for small ledgers. The optional cloud design uses a revisioned document per user, capped at 3 MB. A larger hosted product would need per-entry pagination, migrations and independently verified recovery. No claims of bank integration, audited financial controls or commercial usage are made.
