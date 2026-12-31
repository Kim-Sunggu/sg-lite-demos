/*
 * WireMath: voltage drop maths for WireDrop Lite.
 * Pure calculations with no page access. Loads as a classic script in a browser
 * (global WireMath) and with require() in Node.
 *
 * Every function returns { ok: true, ... } or { ok: false, error: 'CODE', field }.
 */
(function (root, factory) {
  'use strict';
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.WireMath = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  // Copper resistivity in ohm mm2 per metre, about 20 degrees C.
  var RHO_CU = 0.01724;

  // Absorbs floating point noise so that an exact 3% or 5% counts as inside the limit.
  var EPSILON = 1e-9;

  var OK_LIMIT_PCT = 3;
  var WARN_LIMIT_PCT = 5;
  var TARGETS_PCT = Object.freeze([2, 3, 5]);

  var DEFAULTS = Object.freeze({
    voltage: 12,
    current: 10,
    length: 10,
    wireId: 'awg-12',
    targetPct: 3
  });

  // Every value must be greater than 0 and no greater than its limit.
  var LIMITS = Object.freeze({
    voltage: 1000,
    current: 1000,
    length: 10000,
    areaMm2: 1000
  });

  var ERROR_NAMES = {
    voltage: 'VOLTAGE',
    current: 'CURRENT',
    length: 'LENGTH',
    areaMm2: 'AREA'
  };

  // Resistance comes from RHO_CU, so the table always agrees with the drop formula.
  function wire(id, awg, mm2) {
    return Object.freeze({
      id: id,
      awg: awg,
      mm2: mm2,
      label: awg === null ? mm2 + ' mm²' : awg + ' AWG',
      resistanceOhmPerKm: Math.round((RHO_CU * 1000 / mm2) * 10000) / 10000
    });
  }

  // 24 copper sizes in ascending cross-section: 13 AWG and 11 metric.
  var WIRES = Object.freeze([
    wire('mm2-0.75', null, 0.75),
    wire('awg-18', '18', 0.823),
    wire('mm2-1', null, 1),
    wire('awg-16', '16', 1.31),
    wire('mm2-1.5', null, 1.5),
    wire('awg-14', '14', 2.08),
    wire('mm2-2.5', null, 2.5),
    wire('awg-12', '12', 3.31),
    wire('mm2-4', null, 4),
    wire('awg-10', '10', 5.26),
    wire('mm2-6', null, 6),
    wire('awg-8', '8', 8.37),
    wire('mm2-10', null, 10),
    wire('awg-6', '6', 13.3),
    wire('mm2-16', null, 16),
    wire('awg-4', '4', 21.2),
    wire('mm2-25', null, 25),
    wire('awg-2', '2', 33.6),
    wire('mm2-35', null, 35),
    wire('mm2-50', null, 50),
    wire('awg-1/0', '1/0', 53.5),
    wire('awg-2/0', '2/0', 67.4),
    wire('awg-3/0', '3/0', 85),
    wire('awg-4/0', '4/0', 107.2)
  ]);

  function fail(error, field) {
    return { ok: false, error: error, field: field || null };
  }

  function round2(value) {
    var sign = value < 0 ? -1 : 1;
    return sign * Math.round(Math.abs(value) * 100 * (1 + 1e-12)) / 100;
  }

  function checkNumbers(input, fields) {
    if (input === null || typeof input !== 'object') return fail('INVALID_INPUT');
    for (var i = 0; i < fields.length; i += 1) {
      var field = fields[i];
      var value = input[field];
      if (typeof value !== 'number' || !isFinite(value) || value <= 0) {
        return fail('INVALID_' + ERROR_NAMES[field], field);
      }
      if (value > LIMITS[field]) {
        return fail(ERROR_NAMES[field] + '_OUT_OF_RANGE', field);
      }
    }
    return { ok: true };
  }

  function rawDrop(input, areaMm2) {
    var volts = (2 * input.length * input.current * RHO_CU) / areaMm2;
    return { volts: volts, pct: (volts / input.voltage) * 100 };
  }

  function getWire(id) {
    for (var i = 0; i < WIRES.length; i += 1) {
      if (WIRES[i].id === id) return { ok: true, wire: WIRES[i] };
    }
    return fail('UNKNOWN_WIRE', 'wireId');
  }

  // Rates an unrounded percentage: up to 3 is ok, up to 5 is warn, above that is fail.
  function classifyDrop(dropPct) {
    if (typeof dropPct !== 'number' || !isFinite(dropPct) || dropPct < 0) {
      return fail('INVALID_DROP', 'dropPct');
    }
    var status = 'fail';
    if (dropPct <= OK_LIMIT_PCT + EPSILON) status = 'ok';
    else if (dropPct <= WARN_LIMIT_PCT + EPSILON) status = 'warn';
    return { ok: true, status: status };
  }

  // drop = 2 x length x current x rho / area, for a two-wire run with one-way length.
  function calcVoltageDrop(input) {
    var check = checkNumbers(input, ['voltage', 'current', 'length', 'areaMm2']);
    if (!check.ok) return check;
    var raw = rawDrop(input, input.areaMm2);
    return {
      ok: true,
      dropV: round2(raw.volts),
      dropPct: round2(raw.pct),
      endV: round2(input.voltage - raw.volts),
      // The formula can exceed the supply. A real circuit cannot, so callers need to know.
      exceedsSupply: raw.volts >= input.voltage,
      status: classifyDrop(raw.pct).status,
      rawDropPct: raw.pct
    };
  }

  // First size, in ascending mm2, that keeps the drop within the target.
  // awgWire is the first AWG size that also passes, for people who buy by gauge.
  function recommendMinWire(input) {
    var check = checkNumbers(input, ['voltage', 'current', 'length']);
    if (!check.ok) return check;
    if (TARGETS_PCT.indexOf(input.targetPct) === -1) {
      return fail('INVALID_TARGET', 'targetPct');
    }

    var best = null;
    var bestAwg = null;
    for (var i = 0; i < WIRES.length && !bestAwg; i += 1) {
      if (rawDrop(input, WIRES[i].mm2).pct <= input.targetPct + EPSILON) {
        if (!best) best = WIRES[i];
        if (WIRES[i].awg !== null) bestAwg = WIRES[i];
      }
    }
    if (!best) return fail('NO_WIRE_MEETS_TARGET', 'targetPct');

    var drop = rawDrop(input, best.mm2);
    return {
      ok: true,
      wire: best,
      awgWire: bestAwg,
      dropV: round2(drop.volts),
      dropPct: round2(drop.pct)
    };
  }

  // Everything the page shows, from one set of inputs. When no listed size is big enough
  // the drop is still valid, so only `recommendation` carries that error.
  function calculate(input) {
    var check = checkNumbers(input, ['voltage', 'current', 'length']);
    if (!check.ok) return check;
    var found = getWire(input.wireId);
    if (!found.ok) return found;
    var recommendation = recommendMinWire(input);
    if (!recommendation.ok && recommendation.error !== 'NO_WIRE_MEETS_TARGET') {
      return recommendation;
    }

    var result = calcVoltageDrop({
      voltage: input.voltage,
      current: input.current,
      length: input.length,
      areaMm2: found.wire.mm2
    });
    result.wire = found.wire;
    result.targetPct = input.targetPct;
    result.meetsTarget = result.rawDropPct <= input.targetPct + EPSILON;
    result.recommendation = recommendation;
    return result;
  }

  return Object.freeze({
    RHO_CU: RHO_CU,
    DEFAULTS: DEFAULTS,
    LIMITS: LIMITS,
    TARGETS_PCT: TARGETS_PCT,
    WIRES: WIRES,
    getWire: getWire,
    classifyDrop: classifyDrop,
    calcVoltageDrop: calcVoltageDrop,
    recommendMinWire: recommendMinWire,
    calculate: calculate
  });
});
