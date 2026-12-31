# ShutterDoF Lite

A free, offline ND filter calculator for your browser. Enter the shutter speed you metered without a filter, choose one ND filter, and read the corrected shutter time.

It is the free web demo of **ShutterDoF — Offline ND Filter, DoF & Film Reciprocity Calc (Android)** by SG CodeLab.

## Run it

1. Unzip the download.
2. Double-click `index.html`.

There is nothing to install. The page runs without an internet connection and sends nothing anywhere.

## Free and full version

| | Lite (free, web) | Full ($2.99, Android) |
|---|---|---|
| ND filters | 1 filter, ND2 to ND1000 | Stack up to 3, up to ND100000 |
| Corrected shutter time and total stops | Yes | Yes |
| Equivalent EV shift and exposure timer | – | Yes |
| Hyperfocal distance and depth of field | – | 5 camera sensor formats |
| Film reciprocity failure presets | – | 12 presets |
| m/ft switching and EN/KO UI | – | Yes |

Get the full version: https://sunggu-kim.itch.io/shutterdof

## 한국어 안내

ShutterDoF Lite는 ND 필터 1장을 끼웠을 때의 셔터 시간을 계산하는 무료 오프라인 웹 체험판입니다. 압축을 풀고 `index.html`을 더블클릭하면 실행됩니다. ND 필터 3장 스택, 과초점·심도 계산, 필름 상반칙 프리셋, 등가 노출·타이머는 유료 Android 앱(위 링크, $2.99)에 있습니다.

## Tests

Requires Node.js 20 or later. There are no packages to install.

```
node --test tests/lite.test.js
```

## Calculation notes

**Formula:** corrected time (s) = metered time (s) × 2^stops

**ND1000 is treated as exactly 10 stops (×1024).** The default, 1/125 s with ND1000, gives 0.008 × 1024 = 8.192 s.

| Result | Main display | Example |
|---|---|---|
| Under 1 s | Nearest standard 1/3-stop fraction | 0.064 s → `1/15 s` |
| Under 1 s, no fraction within 0.21 stop | 3 decimals | 0.8 s → `0.800 s` |
| 1 to 59.9 s | At most 1 decimal, no trailing `.0` | 8.192 s → `8.2 s`, 8 s → `8 s` |
| 60 s and over | Minutes and seconds, to the nearest second | 128 s → `2m 8s` |
| 3600 s and over | Hours and minutes, to the nearest minute | 30720 s → `8h 32m` |

- "Exact time" always shows the result in seconds, to 3 decimals. Results under 0.001 s read `<0.001 s`.
- A value is rounded before its unit is chosen, so 59.96 s reads `1m 0s`, never `60 s`.
- Speeds are calculated from the number as written: 1/125 is 0.008 s and 1/60 is 0.01667 s.
- Accepted typed input: a fraction (`1/125`, `1/2.5`) or seconds (`0.5`, `2`, `2s`), from 1/100000 s to 3600 s. Use a point for decimals, not a comma.
- Stops must be a whole number from 1 to 10.
- Film reciprocity failure is not applied. On film, long exposures may need more time than shown.

## License

Free for personal use. Redistribution and resale are not allowed. See `LICENSE.txt`.

ⓒ 2026 SG CodeLab
