# FretScale Lite

Free web demo of **FretScale — Offline Guitar & Luthier Fret Spacing Calculator (Android)** by SG CodeLab.

Enter a scale length, a number of frets and a bridge compensation. The fret table and bridge position update as you type. Everything runs on your device, with no network access.

## How to run

1. Unzip the archive.
2. Double-click `index.html`. It opens in your browser; there is nothing to install.

Keep the `css` and `js` folders next to `index.html`.

## Lite and full version

| Feature | Lite (free) | Full app ($2.99) |
|---|---|---|
| Distance from nut, spacing and remaining length for each fret | Yes | Yes |
| Compensated bridge position | Yes | Yes |
| 12 to 27 frets | Yes | Yes |
| Multiscale (fan-fret) offsets, angles and perpendicular fret | No | Yes |
| String tension in kg/lbs, per string and full set | No | Yes |
| 20 instrument and 12 string presets | No | Yes |
| CSV and text copy/export | No | Yes |
| mm/in units, English and Korean | No (mm, English) | Yes |

Get the full version: https://sunggu-kim.itch.io/fretscale

## Tests

Requires Node.js 18 or later. No packages to install.

```
node --test tests/lite.test.js
```

## Calculation notes

| Item | Rule |
|---|---|
| Distance of fret n | `L × (1 − 2^(−n/12))`, rounded to 2 decimals |
| Spacing of fret n | `distance(n) − distance(n−1)`, with fret 0 (the nut) at 0 |
| Remaining length | `L − distance(n)`, uncompensated |
| Bridge position | `L + compensation` |
| Defaults | 648 mm, 24 frets, 2.5 mm |

Decisions where the specification left room:

- **Rounding.** Each distance is calculated directly from the formula and then rounded, so errors do not build up along the neck. Spacing and remaining length use the rounded distances, so the columns always add up. A spacing can therefore differ from the unrounded value by up to 0.01 mm. Halves round away from zero.
- **Scale length.** Must be greater than 0. An upper limit of 10,000 mm guards against typing errors.
- **Compensation.** Zero and negative values are accepted. The size must be smaller than the scale length.
- **Frets.** Whole numbers from 12 to 27.
- **Invalid input.** The results are cleared and a message appears under the field, so old numbers never sit beside a wrong input.
- **Language.** The interface is English only.

## License

Free for personal use. Redistribution and resale are not allowed. See `LICENSE.txt`.
