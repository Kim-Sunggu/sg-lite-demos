# ScopeFOV Lite

A free web demo of **ScopeFOV — Offline Telescope Magnification & FOV Calculator (Android)** by SG CodeLab.
Enter your telescope and eyepiece, and read off magnification, true field of view, exit pupil and focal ratio.

It runs entirely in your browser: no internet connection, account, ads or tracking.

## Run it

1. Unzip the whole `scopefov-lite` folder.
2. Double-click `index.html`.

There is nothing to install.

## Lite and full version

| Feature | Lite (free) | Full Android app ($2.99) |
|---|---|---|
| Magnification, true field, exit pupil, focal ratio | Yes | Yes |
| Barlow magnification and reticle view | – | Yes |
| Optical limits: Dawes resolution, max/min useful magnification, limiting magnitude | – | Yes |
| Compare 2–6 eyepieces side by side, CSV export | – | Yes |
| 16 telescope and 16 eyepiece presets | – | Yes |
| Red night-vision theme | – | Yes |

Get the full version: https://sunggu-kim.itch.io/scopefov

## Calculation notes

| Result | Formula | Decimals | With the defaults |
|---|---|---|---|
| Focal ratio | telescope focal length ÷ aperture | 1 | f/5.0 |
| Magnification | telescope focal length ÷ eyepiece focal length | 1 | 30.0× |
| True field (TFOV) | apparent field ÷ magnification | 2 | 1.73° |
| Exit pupil | aperture ÷ magnification | 1 | 5.0 mm |

Defaults: aperture 150 mm, telescope focal length 750 mm, eyepiece 25 mm, apparent field (AFOV) 52°.

Where the product spec left room, Lite does the following:

- **Rounding:** only the final result is rounded, with halves rounded up. True field and exit pupil use the unrounded magnification.
- **Input range:** every value must be above 0. Upper limits are 10,000 mm aperture, 100,000 mm telescope focal length, 200 mm eyepiece and 180° AFOV.
- **Impossible results:** a result that would round to zero, or a true field above 180°, is not shown.
- **Partial results:** if one input is invalid, results that don't depend on it stay visible.
- **Decimal commas:** `25,4` is read as 25.4. `1,200` could mean 1200 or 1.2, so Lite asks you to retype it.
- **True field is an approximation:** AFOV ÷ magnification ignores eyepiece distortion. The real field can differ by several percent, mostly with wide-angle eyepieces.

## Tests

Requires Node.js 18 or later. No packages to install.

```
node --test tests/lite.test.js
```

## License

Free for personal use. Redistribution and resale are not allowed. See `LICENSE.txt`.

ⓒ 2026 SG CodeLab
