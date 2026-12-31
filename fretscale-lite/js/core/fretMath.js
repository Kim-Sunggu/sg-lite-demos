/*
 * FretScale Lite: equal-temperament fret math (12 frets per octave).
 * Pure calculations, no browser APIs. Loads as a classic script
 * (global FretMath) or through require() in Node.
 *
 * Every function returns { ok: true, ... } or { ok: false, error: 'CODE' }.
 * All lengths are millimetres, rounded to 2 decimals.
 */
(function (root, factory) {
  'use strict';
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.FretMath = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var LIMITS = Object.freeze({
    maxScaleLength: 10000, // sanity limit, far above any fretted instrument
    minFrets: 12,
    maxFrets: 27
  });

  var DEFAULTS = Object.freeze({
    scaleLength: 648,
    fretCount: 24,
    compensation: 2.5
  });

  function fail(code) {
    return { ok: false, error: code };
  }

  function isNumber(value) {
    return typeof value === 'number' && Number.isFinite(value);
  }

  // Round half away from zero to 2 decimals. The epsilon factor corrects
  // values such as 1.005, which are stored slightly below the half.
  function round2(value) {
    var scaled = Math.round(Math.abs(value) * 100 * (1 + Number.EPSILON));
    return scaled === 0 ? 0 : (value < 0 ? -scaled : scaled) / 100;
  }

  function validateScaleLength(scaleLength) {
    if (!isNumber(scaleLength)) return fail('SCALE_NOT_A_NUMBER');
    if (scaleLength <= 0) return fail('SCALE_NOT_POSITIVE');
    if (scaleLength > LIMITS.maxScaleLength) return fail('SCALE_TOO_LARGE');
    return { ok: true, value: scaleLength };
  }

  function validateFretCount(fretCount) {
    if (!isNumber(fretCount)) return fail('FRETS_NOT_A_NUMBER');
    if (!Number.isInteger(fretCount)) return fail('FRETS_NOT_INTEGER');
    if (fretCount < LIMITS.minFrets || fretCount > LIMITS.maxFrets) {
      return fail('FRETS_OUT_OF_RANGE');
    }
    return { ok: true, value: fretCount };
  }

  // Negative compensation is allowed. It only has to be smaller than the
  // scale length, so the bridge always lands beyond the nut.
  function validateCompensation(scaleLength, compensation) {
    var scale = validateScaleLength(scaleLength);
    if (!isNumber(compensation)) return fail('COMPENSATION_NOT_A_NUMBER');
    if (!scale.ok) return scale;
    if (Math.abs(compensation) >= scaleLength) {
      return fail('COMPENSATION_OUT_OF_RANGE');
    }
    return { ok: true, value: compensation };
  }

  function validateFretNumber(fret, lowest) {
    return Number.isInteger(fret) && fret >= lowest && fret <= LIMITS.maxFrets;
  }

  function rawDistance(scaleLength, fret) {
    return scaleLength * (1 - Math.pow(2, -fret / 12));
  }

  // distance(n) = L * (1 - 2^(-n/12)), fret 0 being the nut.
  function fretDistance(scaleLength, fret) {
    var scale = validateScaleLength(scaleLength);
    if (!scale.ok) return scale;
    if (!validateFretNumber(fret, 0)) return fail('FRET_NUMBER_INVALID');
    return { ok: true, value: round2(rawDistance(scaleLength, fret)) };
  }

  // spacing(n) = distance(n) - distance(n-1), taken from the rounded
  // distances so the printed columns always add up.
  function fretSpacing(scaleLength, fret) {
    var scale = validateScaleLength(scaleLength);
    if (!scale.ok) return scale;
    if (!validateFretNumber(fret, 1)) return fail('FRET_NUMBER_INVALID');
    return {
      ok: true,
      value: round2(
        round2(rawDistance(scaleLength, fret)) -
        round2(rawDistance(scaleLength, fret - 1))
      )
    };
  }

  // remaining(n) = L - distance(n)
  function remainingLength(scaleLength, fret) {
    var distance = fretDistance(scaleLength, fret);
    if (!distance.ok) return distance;
    return { ok: true, value: round2(scaleLength - distance.value) };
  }

  // bridge = L + compensation
  function bridgePosition(scaleLength, compensation) {
    var check = validateCompensation(scaleLength, compensation);
    if (!check.ok) return check;
    return { ok: true, value: round2(scaleLength + compensation) };
  }

  function buildFretTable(scaleLength, fretCount) {
    var scale = validateScaleLength(scaleLength);
    if (!scale.ok) return scale;
    var frets = validateFretCount(fretCount);
    if (!frets.ok) return frets;

    var rows = [];
    for (var n = 1; n <= fretCount; n += 1) {
      rows.push({
        fret: n,
        distance: fretDistance(scaleLength, n).value,
        spacing: fretSpacing(scaleLength, n).value,
        remaining: remainingLength(scaleLength, n).value
      });
    }
    return { ok: true, rows: rows };
  }

  function calculate(input) {
    if (input === null || typeof input !== 'object') return fail('INPUT_MISSING');
    var table = buildFretTable(input.scaleLength, input.fretCount);
    if (!table.ok) return table;
    var bridge = bridgePosition(input.scaleLength, input.compensation);
    if (!bridge.ok) return bridge;
    return { ok: true, rows: table.rows, bridgePosition: bridge.value };
  }

  return Object.freeze({
    LIMITS: LIMITS,
    DEFAULTS: DEFAULTS,
    validateScaleLength: validateScaleLength,
    validateFretCount: validateFretCount,
    validateCompensation: validateCompensation,
    fretDistance: fretDistance,
    fretSpacing: fretSpacing,
    remainingLength: remainingLength,
    bridgePosition: bridgePosition,
    buildFretTable: buildFretTable,
    calculate: calculate
  });
});
