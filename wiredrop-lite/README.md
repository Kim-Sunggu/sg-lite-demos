# WireDrop Lite

A free web demo of WireDrop, the offline voltage drop and wire gauge calculator for Android by SG CodeLab. It finds the voltage drop on a DC two-wire copper run and the smallest wire size that meets your target.

**For reference only — verify with local electrical codes (NEC/IEC/KEC) and a licensed electrician.**

## Run it

Unzip the folder and double-click `index.html`. There is nothing to install and no internet connection is needed.

## Lite and full version

| Feature | Lite (free) | Full Android app ($3.99) |
| --- | --- | --- |
| DC voltage drop, copper | Yes | Yes |
| Smallest wire for a 2%, 3% or 5% target | Yes | Yes |
| 3% / 5% rating | Yes | Yes |
| AC 1φ/3φ, aluminum, temperature correction | No | Yes |
| Load to current, 125% continuous load, breaker sizing | No | Yes |
| Conduit fill (EMT/PVC, 53/31/40%) | No | Yes |
| 48-entry AWG/mm² and conduit tables | No | Yes |
| Meter/foot conversion, English/Korean | No | Yes |

Upgrade: https://sunggu-kim.itch.io/wiredrop

## How it calculates

- Drop (V) = 2 × one-way length (m) × current (A) × 0.01724 / wire area (mm²)
- Drop (%) = drop / system voltage × 100
- End voltage = system voltage − drop
- Rating: up to 3% is ok, up to 5% is a warning, above 5% fails
- Smallest wire: the first size in the table, from thinnest to thickest, whose drop is within the target

Results show two decimals. Defaults are 12 V, 10 A, 10 m, 12 AWG and a 3% target.

## Reference notes

- **Voltage drop only.** The recommended size is not checked for ampacity. On a short run it can be too thin to carry the current safely.
- **Resistivity.** 0.01724 Ω·mm²/m is copper at about 20 °C. Hotter wire drops more.
- **Wire table.** 24 sizes: AWG 18, 16, 14, 12, 10, 8, 6, 4, 2, 1/0, 2/0, 3/0 and 4/0, plus 0.75, 1, 1.5, 2.5, 4, 6, 10, 16, 25, 35 and 50 mm². AWG areas are rounded standard values. AWG 3 and 1 are left out.
- **Resistance per km** in the table is worked out from the resistivity above, so it can differ slightly from the maximum values printed in cable standards.
- **Rounding.** Ratings and recommendations use the unrounded percentage. A drop of 3.004% shows as 3.00% but is rated above 3%.
- **AWG alternative.** When the smallest size is metric, the page also names the smallest AWG size that passes.
- **Input limits.** Values must be above 0 and at most 1000 V, 1000 A and 10,000 m.
- **Drop above the supply.** If the formula gives a drop at or above the system voltage, the end voltage shows a dash and the page says the load cannot run.

## Tests

Requires Node.js 20 or later. From this folder:

```
node --test tests/lite.test.js
```

## License

Free for personal use. Redistribution and resale are not allowed. See `LICENSE.txt`.

ⓒ 2026 SG CodeLab
