/*
 * OpticsMath: pure telescope calculations for ScopeFOV Lite.
 *
 * No page access and no storage. Works as a classic script (global OpticsMath)
 * and through require() in Node.
 *
 * Every calculation returns
 *   { ok: true, value, raw, text }   value = rounded number, text = fixed decimals
 *   { ok: false, error: 'CODE' }     with `field` when one input is to blame
 *
 * Rounding happens once, on the final value. Exit pupil and true field use the
 * unrounded magnification.
 */
(function (root, factory) {
  'use strict';
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.OpticsMath = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var DEFAULTS = Object.freeze({
    aperture: 150,
    focalLength: 750,
    eyepiece: 25,
    afov: 52
  });

  // Every input must be greater than 0 and no larger than this.
  var LIMITS = Object.freeze({
    aperture: 10000,
    focalLength: 100000,
    eyepiece: 200,
    afov: 180
  });

  var DECIMALS = Object.freeze({
    focalRatio: 1,
    magnification: 1,
    trueField: 2,
    exitPupil: 1
  });

  var MAX_TRUE_FIELD = 180;

  function fail(code, field) {
    var result = { ok: false, error: code };
    if (field) { result.field = field; }
    return result;
  }

  function isFiniteNumber(value) {
    return typeof value === 'number' && isFinite(value);
  }

  /* Checks one input: a finite number, above 0, within its limit. */
  function validateInput(field, value) {
    if (!Object.prototype.hasOwnProperty.call(LIMITS, field)) {
      return fail('UNKNOWN_FIELD', field);
    }
    if (!isFiniteNumber(value)) { return fail('NOT_A_NUMBER', field); }
    if (value <= 0) { return fail('NOT_POSITIVE', field); }
    if (value > LIMITS[field]) { return fail('OUT_OF_RANGE', field); }
    return { ok: true, value: value };
  }

  function validateAll(values) {
    var fields = Object.keys(values);
    for (var i = 0; i < fields.length; i += 1) {
      var check = validateInput(fields[i], values[fields[i]]);
      if (!check.ok) { return check; }
    }
    return { ok: true };
  }

  /*
   * Turns typed text into a number. Accepts "25.4" and "25,4". A comma followed
   * by exactly three digits ("1,200") could mean 1200 or 1.2, so it is refused.
   */
  function parseInput(text) {
    var cleaned = String(text === null || text === undefined ? '' : text).trim();
    if (cleaned === '') { return fail('EMPTY'); }
    if (/^[+-]?\d+,\d{3}$/.test(cleaned)) { return fail('AMBIGUOUS_COMMA'); }
    if (!/^[+-]?(\d+([.,]\d*)?|[.,]\d+)$/.test(cleaned)) { return fail('NOT_A_NUMBER'); }
    var value = Number(cleaned.replace(',', '.'));
    return isFiniteNumber(value) ? { ok: true, value: value } : fail('NOT_A_NUMBER');
  }

  /* Rounds half up. toPrecision clears binary noise, so 1.005 becomes 1.01. */
  function roundTo(value, decimals) {
    if (!isFiniteNumber(value)) { return fail('NOT_A_NUMBER'); }
    if (!isFiniteNumber(decimals) || decimals < 0 || decimals > 6 ||
        Math.floor(decimals) !== decimals) {
      return fail('BAD_DECIMALS');
    }
    var factor = Math.pow(10, decimals);
    var scaled = Number((value * factor).toPrecision(12));
    var rounded = Math.round(scaled) / factor;
    return { ok: true, value: rounded, text: rounded.toFixed(decimals) };
  }

  /* Refuses results that would be displayed as zero. */
  function finish(raw, decimals) {
    var rounded = roundTo(raw, decimals);
    if (!rounded.ok || rounded.value <= 0) { return fail('RESULT_OUT_OF_RANGE'); }
    return { ok: true, value: rounded.value, raw: raw, text: rounded.text };
  }

  /* Focal ratio = telescope focal length / aperture */
  function focalRatio(focalLength, aperture) {
    var check = validateAll({ focalLength: focalLength, aperture: aperture });
    if (!check.ok) { return check; }
    return finish(focalLength / aperture, DECIMALS.focalRatio);
  }

  /* Magnification = telescope focal length / eyepiece focal length */
  function magnification(focalLength, eyepiece) {
    var check = validateAll({ focalLength: focalLength, eyepiece: eyepiece });
    if (!check.ok) { return check; }
    return finish(focalLength / eyepiece, DECIMALS.magnification);
  }

  /* True field = apparent field / magnification */
  function trueField(afov, focalLength, eyepiece) {
    var check = validateAll({ afov: afov, focalLength: focalLength, eyepiece: eyepiece });
    if (!check.ok) { return check; }
    var raw = afov / (focalLength / eyepiece);
    if (raw > MAX_TRUE_FIELD) { return fail('RESULT_OUT_OF_RANGE'); }
    return finish(raw, DECIMALS.trueField);
  }

  /* Exit pupil = aperture / magnification */
  function exitPupil(aperture, focalLength, eyepiece) {
    var check = validateAll({ aperture: aperture, focalLength: focalLength, eyepiece: eyepiece });
    if (!check.ok) { return check; }
    return finish(aperture / (focalLength / eyepiece), DECIMALS.exitPupil);
  }

  /* All four results at once; stops at the first problem. */
  function calculate(input) {
    if (!input || typeof input !== 'object') { return fail('NO_INPUT'); }
    var results = {
      focalRatio: focalRatio(input.focalLength, input.aperture),
      magnification: magnification(input.focalLength, input.eyepiece),
      trueField: trueField(input.afov, input.focalLength, input.eyepiece),
      exitPupil: exitPupil(input.aperture, input.focalLength, input.eyepiece)
    };
    var names = Object.keys(results);
    for (var i = 0; i < names.length; i += 1) {
      if (!results[names[i]].ok) { return results[names[i]]; }
    }
    results.ok = true;
    return results;
  }

  return Object.freeze({
    DEFAULTS: DEFAULTS,
    LIMITS: LIMITS,
    DECIMALS: DECIMALS,
    validateInput: validateInput,
    parseInput: parseInput,
    roundTo: roundTo,
    focalRatio: focalRatio,
    magnification: magnification,
    trueField: trueField,
    exitPupil: exitPupil,
    calculate: calculate
  });
});
