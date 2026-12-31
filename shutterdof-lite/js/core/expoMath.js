/*
 * ShutterDoF Lite - ExpoMath
 * Pure exposure maths. No page or storage access, so the same file runs as a
 * classic script (global ExpoMath) and through require() in Node.
 * Every function returns { ok: true, ... } or { ok: false, error: 'CODE' }.
 */
(function (root, factory) {
  'use strict';
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.ExpoMath = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var LIMITS = Object.freeze({
    minBaseSeconds: 0.00001, // 1/100000 s, beyond the fastest electronic shutters
    maxBaseSeconds: 3600,    // 1 hour
    minStops: 1,
    maxStops: 10
  });

  var ND_PRESETS = freezeList([
    { name: 'ND2', stops: 1 },
    { name: 'ND4', stops: 2 },
    { name: 'ND8', stops: 3 },
    { name: 'ND16', stops: 4 },
    { name: 'ND32', stops: 5 },
    { name: 'ND64', stops: 6 },
    { name: 'ND128', stops: 7 },
    { name: 'ND256', stops: 8 },
    { name: 'ND512', stops: 9 },
    { name: 'ND1000', stops: 10 }
  ]);

  var SHUTTER_PRESETS = freezeList([
    '1/8000', '1/4000', '1/2000', '1/1000', '1/500', '1/250', '1/125',
    '1/60', '1/30', '1/15', '1/8', '1/4', '1/2',
    '1', '2', '4', '8', '15', '30'
  ].map(function (value) {
    var parts = value.split('/');
    var seconds = parts.length === 2 ? Number(parts[0]) / Number(parts[1]) : Number(value);
    return { value: value, label: value + ' s', seconds: seconds };
  }));

  var DEFAULTS = Object.freeze({ shutter: '1/125', stops: 10 });

  // Denominators of the standard 1/3-stop shutter scale (1/n s).
  var STANDARD_DENOMINATORS = Object.freeze([
    8000, 6400, 5000, 4000, 3200, 2500, 2000, 1600, 1250, 1000, 800, 640,
    500, 400, 320, 250, 200, 160, 125, 100, 80, 60, 50, 40, 30, 25, 20, 15,
    13, 10, 8, 6, 5, 4, 3, 2
  ]);

  // Half of the widest 1/3-stop gap on that scale (1/8 to 1/6 is 0.415 stop).
  var FRACTION_TOLERANCE_STOPS = 0.21;

  function freezeList(list) {
    return Object.freeze(list.map(function (item) { return Object.freeze(item); }));
  }

  function fail(code) {
    return { ok: false, error: code };
  }

  function checkPositive(seconds) {
    if (typeof seconds !== 'number' || !isFinite(seconds)) return 'NOT_A_NUMBER';
    if (seconds <= 0) return 'NOT_POSITIVE';
    return null;
  }

  function checkBase(seconds) {
    var error = checkPositive(seconds);
    if (error) return error;
    if (seconds < LIMITS.minBaseSeconds || seconds > LIMITS.maxBaseSeconds) return 'OUT_OF_RANGE';
    return null;
  }

  function checkStops(stops) {
    if (typeof stops !== 'number' || !isFinite(stops) || Math.floor(stops) !== stops) {
      return 'INVALID_STOPS';
    }
    if (stops < LIMITS.minStops || stops > LIMITS.maxStops) return 'STOPS_OUT_OF_RANGE';
    return null;
  }

  function groupThousands(text) {
    var parts = text.split('.');
    parts[0] = parts[0].replace(/\B(?=(\d{3})+$)/g, ',');
    return parts.join('.');
  }

  /** '1/125', '0.5', '2s', '1/60 s' -> { ok, seconds } */
  function parseShutter(input) {
    var text, match, numerator, denominator, seconds, error;
    if (typeof input === 'number') {
      seconds = input;
    } else {
      if (typeof input !== 'string') return fail('NOT_A_NUMBER');
      text = input.trim().replace(/\s*(?:s|sec|"|\u2033)$/i, '');
      if (text === '') return fail(input.trim() === '' ? 'EMPTY' : 'NOT_A_NUMBER');
      match = /^([+-]?(?:\d+\.?\d*|\.\d+))(?:\s*\/\s*([+-]?(?:\d+\.?\d*|\.\d+)))?$/.exec(text);
      if (!match) return fail('NOT_A_NUMBER');
      numerator = Number(match[1]);
      denominator = match[2] === undefined ? 1 : Number(match[2]);
      if (denominator === 0) return fail('DIVIDE_BY_ZERO');
      if (denominator < 0) return fail('NOT_POSITIVE');
      seconds = numerator / denominator;
    }
    error = checkBase(seconds);
    return error ? fail(error) : { ok: true, seconds: seconds };
  }

  /** Nearest standard 1/n s speed, with its distance in stops. */
  function nearestFraction(seconds) {
    var error = checkPositive(seconds);
    var best = null;
    if (error) return fail(error);
    STANDARD_DENOMINATORS.forEach(function (denominator) {
      var distance = Math.abs(Math.log(seconds * denominator) / Math.LN2);
      if (best === null || distance < best.distance) {
        best = { denominator: denominator, distance: distance };
      }
    });
    return {
      ok: true,
      denominator: best.denominator,
      text: '1/' + best.denominator + ' s',
      distanceStops: best.distance
    };
  }

  /** Seconds with at most 3 decimals. Always 3 decimals below 1 s. */
  function formatExact(seconds) {
    var error = checkPositive(seconds);
    var fixed;
    if (error) return fail(error);
    if (seconds < 0.001) return { ok: true, text: '<0.001 s' };
    fixed = seconds.toFixed(3);
    if (Number(fixed) >= 1) fixed = String(Number(fixed));
    return { ok: true, text: groupThousands(fixed) + ' s' };
  }

  /**
   * Readable shutter time.
   *   under 1 s       nearest standard fraction, else 3 decimals
   *   1 to 59.9 s     'N s', at most 1 decimal
   *   60 s and over   'Xm Ys', to the second
   *   3600 s and over 'Xh Ym', to the minute
   * Rounding happens before the unit is picked, so '60 s' or '1m 60s' never appear.
   */
  function formatDuration(seconds) {
    var error = checkPositive(seconds);
    var exact, nearest, tenths, whole, minutes, text, unit;
    if (error) return fail(error);

    exact = formatExact(seconds).text;
    tenths = Math.round(seconds * 10) / 10;
    whole = Math.round(seconds);

    if (Number(seconds.toFixed(3)) < 1) {
      nearest = nearestFraction(seconds);
      if (nearest.distanceStops <= FRACTION_TOLERANCE_STOPS) {
        text = nearest.text;
        unit = 'fraction';
      } else if (seconds < 1 / 8000) {
        text = '1/' + Math.round(1 / seconds) + ' s';
        unit = 'fraction';
      } else {
        text = exact;
        unit = 'decimal';
      }
    } else if (tenths < 60) {
      text = String(tenths) + ' s';
      unit = 'seconds';
    } else if (whole < 3600) {
      text = Math.floor(whole / 60) + 'm ' + (whole % 60) + 's';
      unit = 'minutes';
    } else {
      minutes = Math.round(seconds / 60);
      text = groupThousands(String(Math.floor(minutes / 60))) + 'h ' + (minutes % 60) + 'm';
      unit = 'hours';
    }
    return { ok: true, text: text, exact: exact, unit: unit };
  }

  /**
   * seconds = base x 2^stops
   * input: { shutter: '1/125' | seconds, stops: 1..10 }
   */
  function calculateExposure(input) {
    var base, stopsError, factor, seconds, formatted;
    if (input === null || typeof input !== 'object') return fail('INVALID_INPUT');
    base = parseShutter(input.shutter);
    if (!base.ok) return base;
    stopsError = checkStops(input.stops);
    if (stopsError) return fail(stopsError);

    factor = Math.pow(2, input.stops);
    seconds = base.seconds * factor;
    formatted = formatDuration(seconds);
    return {
      ok: true,
      baseSeconds: base.seconds,
      totalStops: input.stops,
      factor: factor,
      seconds: seconds,
      roundedSeconds: Number(seconds.toFixed(3)),
      display: formatted.text,
      exact: formatted.exact,
      unit: formatted.unit
    };
  }

  return Object.freeze({
    LIMITS: LIMITS,
    DEFAULTS: DEFAULTS,
    ND_PRESETS: ND_PRESETS,
    SHUTTER_PRESETS: SHUTTER_PRESETS,
    parseShutter: parseShutter,
    nearestFraction: nearestFraction,
    formatExact: formatExact,
    formatDuration: formatDuration,
    calculateExposure: calculateExposure
  });
});
