# SpoolCost Lite

A free web demo of SpoolCost by SG CodeLab. Enter five numbers from a 3D print and see what the filament and electricity cost, as you type. It runs entirely in your browser, with no account, ads or tracking.

## Open it

1. Unzip the folder.
2. Double-click `index.html`.

There is nothing to install and no internet connection is needed. Keep the `css` and `js` folders next to `index.html`.

## Lite and full version

| | Lite (free, web) | Full (Android, $3.99) |
|---|---|---|
| Material cost | Yes | Yes |
| Electricity cost | Yes | Yes |
| Total base cost of one print | Yes | Yes |
| Average cost per print hour | Yes | Yes |
| Failure rate, machine depreciation, labor, marketplace fees | – | Yes |
| Suggested selling price from a target margin | – | Yes |
| Filament length-to-weight converter (1.75/2.85mm) | – | Yes |
| Spool inventory tracker | – | Yes |
| 16 material and 16 printer presets | – | Yes |
| CSV quote copy and 4 currencies | – | Yes |

Get the full version: https://sunggu-kim.itch.io/spoolcost

## How the cost is worked out

| Figure | Formula |
|---|---|
| Material | (grams / 1000) × price per kg |
| Electricity | (watts / 1000) × hours × price per kWh |
| Total | material + electricity |
| Average per hour | total / hours |

Example values: 85 g, $22/kg, 4.5 hr, 120 W, $0.15/kWh. They give $1.87 material, $0.08 electricity, $1.95 total and $0.43/hr.

## Calculation notes

These cover points the product spec left open.

- **Rounding:** every figure is rounded half-up to 2 decimals, once, at the end. The total adds the unrounded costs, so the displayed lines can differ from the displayed total by $0.01.
- **Zero:** 0 is accepted in every field. With 0 hours, the hourly average shows "–" and the other figures still work.
- **Upper limits (typing-slip guard):** 100,000 g, $10,000/kg, 10,000 hr, 10,000 W, $100/kWh.
- **Decimal comma:** `4,5` is read as 4.5. `1,000` could mean 1 or 1000, so the calculator asks for it without the comma.
- **Invalid entries:** the field shows how to fix it, and the results show "–" until every field is valid.
- **Not saved:** entries are not stored by the calculator.

## Tests

Requires Node.js 18 or later. No packages to install.

```
node --test tests/lite.test.js
```

## Files

```
spoolcost-lite/
├── index.html
├── css/styles.css
├── js/core/costMath.js   calculations only, no page access
├── js/app.js             inputs and display
├── tests/lite.test.js
├── README.md
└── LICENSE.txt
```

ⓒ 2026 SG CodeLab. Free for personal use; no redistribution or resale. See `LICENSE.txt`.
