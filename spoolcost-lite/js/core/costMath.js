/*
 * SpoolCost Lite - cost math (pure, no page access)
 * Classic script UMD: a global named CostMath in the browser, module.exports in Node.
 *
 * Every calculation returns { ok: true, ... } or { ok: false, error: 'CODE', ... }.
 * Error codes: INVALID_INPUT, EMPTY, INVALID_NUMBER, AMBIGUOUS_COMMA,
 *              NEGATIVE, OUT_OF_RANGE, ZERO_HOURS, UNKNOWN_FIELD
 */
(function (root, factory) {
  'use strict';
  if (typeof module === 'object' && module && module.exports) {
    module.exports = factory();
  } else {
    root.CostMath = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var FIELDS = Object.freeze(['grams', 'pricePerKg', 'hours', 'watts', 'ratePerKwh']);

  var DEFAULTS = Object.freeze({
    grams: 85,
    pricePerKg: 22,
    hours: 4.5,
    watts: 120,
    ratePerKwh: 0.15
  });

  // Upper bounds only catch typing slips; the lower bound is 0 for every field.
  var LIMITS = Object.freeze({
    grams: 100000,
    pricePerKg: 10000,
    hours: 10000,
    watts: 10000,
    ratePerKwh: 100
  });

  function fail(error, field) {
    var result = { ok: false, error: error };
    if (field) { result.field = field; }
    return result;
  }

  function has(object, key) {
    return Object.prototype.hasOwnProperty.call(object, key);
  }

  function isFiniteNumber(value) {
    return typeof value === 'number' && isFinite(value);
  }

  // Half-up to 2 decimals. toPrecision(15) removes binary noise first, so
  // 1.005 (stored as 1.00499999999999989...) rounds to 1.01 rather than 1.00.
  function cents(value) {
    return Math.round(Number((value * 100).toPrecision(15))) / 100;
  }

  function round2(value) {
    if (!isFiniteNumber(value)) { return fail('INVALID_NUMBER'); }
    if (value < 0) { return fail('NEGATIVE'); }
    return { ok: true, value: cents(value) };
  }

  function validateField(field, value) {
    if (!has(LIMITS, field)) { return fail('UNKNOWN_FIELD', field); }
    if (!isFiniteNumber(value)) { return fail('INVALID_NUMBER', field); }
    if (value < 0) { return fail('NEGATIVE', field); }
    if (value > LIMITS[field]) { return fail('OUT_OF_RANGE', field); }
    return { ok: true, value: value + 0 }; // + 0 turns -0 into 0
  }

  // Text typed by a person -> validated number. One comma is read as a decimal
  // comma ("4,5"), except where it could be a thousands separator ("1,000").
  function parseField(field, text) {
    var raw = String(text === null || text === undefined ? '' : text).trim();
    if (raw === '') { return fail('EMPTY', field); }
    if (/^[+-]?[1-9]\d{0,2}(,\d{3})+(\.\d*)?$/.test(raw)) { return fail('AMBIGUOUS_COMMA', field); }
    if (/^[+-]?\d*,\d*$/.test(raw)) { raw = raw.replace(',', '.'); }
    if (!/^[+-]?(\d+\.?\d*|\.\d+)$/.test(raw)) { return fail('INVALID_NUMBER', field); }
    return validateField(field, Number(raw));
  }

  function validateAll(input, fields) {
    if (input === null || typeof input !== 'object') { return fail('INVALID_INPUT'); }
    for (var i = 0; i < fields.length; i += 1) {
      var check = validateField(fields[i], input[fields[i]]);
      if (!check.ok) { return check; }
    }
    return { ok: true };
  }

  // `value` is rounded for display; `exact` is kept so that later steps
  // do not add up already-rounded numbers.
  function amount(exact) {
    return { ok: true, value: cents(exact), exact: exact };
  }

  // (grams / 1000) x price per kg
  function materialCost(input) {
    var check = validateAll(input, ['grams', 'pricePerKg']);
    if (!check.ok) { return check; }
    return amount((input.grams / 1000) * input.pricePerKg);
  }

  // (watts / 1000) x hours x price per kWh
  function electricityCost(input) {
    var check = validateAll(input, ['watts', 'hours', 'ratePerKwh']);
    if (!check.ok) { return check; }
    return amount((input.watts / 1000) * input.hours * input.ratePerKwh);
  }

  // total / hours, guarded against division by zero
  function hourlyCost(total, hours) {
    if (!isFiniteNumber(total)) { return fail('INVALID_NUMBER', 'total'); }
    if (total < 0) { return fail('NEGATIVE', 'total'); }
    var check = validateField('hours', hours);
    if (!check.ok) { return check; }
    if (hours === 0) { return fail('ZERO_HOURS', 'hours'); }
    var exact = total / hours;
    if (!isFinite(exact)) { return fail('OUT_OF_RANGE', 'hours'); }
    return amount(exact);
  }

  // Everything the Lite screen shows. With 0 hours the other three figures are
  // still valid, so the call succeeds and costPerHour is null.
  function calculate(input) {
    var check = validateAll(input, FIELDS);
    if (!check.ok) { return check; }
    var material = materialCost(input);
    var electricity = electricityCost(input);
    var total = amount(material.exact + electricity.exact);
    var hourly = hourlyCost(total.exact, input.hours);
    return {
      ok: true,
      materialCost: material.value,
      electricityCost: electricity.value,
      totalCost: total.value,
      costPerHour: hourly.ok ? hourly.value : null
    };
  }

  return Object.freeze({
    FIELDS: FIELDS,
    DEFAULTS: DEFAULTS,
    LIMITS: LIMITS,
    round2: round2,
    validateField: validateField,
    parseField: parseField,
    materialCost: materialCost,
    electricityCost: electricityCost,
    hourlyCost: hourlyCost,
    calculate: calculate
  });
});
