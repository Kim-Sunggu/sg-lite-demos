/* FretScale Lite: reads the inputs, shows the results. Math lives in FretMath. */
(function () {
  'use strict';

  var FretMath = window.FretMath;
  var LIMITS = FretMath.LIMITS;
  var DEFAULTS = FretMath.DEFAULTS;
  var EMPTY = '–';

  var MESSAGES = {
    SCALE_NOT_A_NUMBER: 'Enter the scale length in mm, for example 648.',
    SCALE_NOT_POSITIVE: 'Scale length must be greater than 0 mm.',
    SCALE_TOO_LARGE: 'Scale length can be up to ' + LIMITS.maxScaleLength + ' mm.',
    FRETS_NOT_A_NUMBER: 'Enter the number of frets, from ' + LIMITS.minFrets + ' to ' + LIMITS.maxFrets + '.',
    FRETS_NOT_INTEGER: 'Number of frets must be a whole number.',
    FRETS_OUT_OF_RANGE: 'Number of frets must be from ' + LIMITS.minFrets + ' to ' + LIMITS.maxFrets + '.',
    COMPENSATION_NOT_A_NUMBER: 'Enter the compensation in mm. Use 0 for none.',
    COMPENSATION_OUT_OF_RANGE: 'Compensation must be smaller than the scale length.'
  };

  // Inlay positions, shown as small dots beside the fret number.
  var SINGLE_DOTS = [3, 5, 7, 9, 15, 17, 19, 21, 27];
  var OCTAVES = [12, 24];

  function byId(id) {
    return document.getElementById(id);
  }

  var fields = {
    scaleLength: { input: byId('scale-length'), error: byId('scale-length-error') },
    fretCount: { input: byId('fret-count'), error: byId('fret-count-error') },
    compensation: { input: byId('compensation'), error: byId('compensation-error') }
  };

  var bridgeValue = byId('bridge-value');
  var bridgeSum = byId('bridge-sum');
  var octaveValue = byId('octave-value');
  var lastLabel = byId('last-label');
  var lastValue = byId('last-value');
  var tableNote = byId('table-note');
  var tableBody = byId('fret-rows');

  function readNumber(input) {
    var text = input.value.trim();
    return text === '' ? NaN : Number(text);
  }

  function mm(value) {
    return value.toFixed(2);
  }

  function showFieldState(field, result) {
    var message = result.ok ? '' : MESSAGES[result.error] || 'Check this value.';
    if (field.error.textContent !== message) field.error.textContent = message;
    field.input.setAttribute('aria-invalid', message ? 'true' : 'false');
  }

  function createCell(tag, text) {
    var cell = document.createElement(tag);
    cell.textContent = text;
    return cell;
  }

  function createRow(row) {
    var tr = document.createElement('tr');
    var head = createCell('th', String(row.fret));
    head.scope = 'row';
    if (OCTAVES.indexOf(row.fret) !== -1) {
      tr.className = 'is-octave';
      head.className = 'dot dot-double';
    } else if (SINGLE_DOTS.indexOf(row.fret) !== -1) {
      head.className = 'dot';
    }
    tr.appendChild(head);
    tr.appendChild(createCell('td', mm(row.distance)));
    tr.appendChild(createCell('td', mm(row.spacing)));
    tr.appendChild(createCell('td', mm(row.remaining)));
    return tr;
  }

  function showResult(values, result) {
    var last = result.rows[result.rows.length - 1];
    var sign = values.compensation < 0 ? ' − ' : ' + ';
    bridgeValue.textContent = mm(result.bridgePosition);
    bridgeSum.textContent = values.scaleLength + ' mm scale' + sign +
      Math.abs(values.compensation) + ' mm compensation';
    octaveValue.textContent = mm(result.rows[11].distance);
    lastLabel.textContent = 'Fret ' + last.fret + ' (last)';
    lastValue.textContent = mm(last.distance);
    tableNote.textContent = 'All ' + result.rows.length + ' frets, in mm. Measure every fret from the nut.';
    tableBody.replaceChildren.apply(tableBody, result.rows.map(createRow));
  }

  // Never leave old numbers next to an invalid input.
  function clearResult() {
    bridgeValue.textContent = EMPTY;
    bridgeSum.textContent = 'Fix the highlighted input to see results.';
    octaveValue.textContent = EMPTY;
    lastLabel.textContent = 'Last fret';
    lastValue.textContent = EMPTY;
    tableNote.textContent = 'Fix the highlighted input to see the fret table.';
    tableBody.replaceChildren();
  }

  function update() {
    var values = {
      scaleLength: readNumber(fields.scaleLength.input),
      fretCount: readNumber(fields.fretCount.input),
      compensation: readNumber(fields.compensation.input)
    };

    var scale = FretMath.validateScaleLength(values.scaleLength);
    var compensation = FretMath.validateCompensation(values.scaleLength, values.compensation);
    // A bad scale length is reported once, on its own field.
    if (!scale.ok && compensation.error === scale.error) compensation = { ok: true };

    showFieldState(fields.scaleLength, scale);
    showFieldState(fields.fretCount, FretMath.validateFretCount(values.fretCount));
    showFieldState(fields.compensation, compensation);

    var result = FretMath.calculate(values);
    if (result.ok) {
      showResult(values, result);
    } else {
      clearResult();
    }
  }

  function stepFrets(change) {
    var current = readNumber(fields.fretCount.input);
    var next = Number.isFinite(current) ? Math.round(current) + change : DEFAULTS.fretCount;
    fields.fretCount.input.value = String(Math.min(LIMITS.maxFrets, Math.max(LIMITS.minFrets, next)));
    update();
  }

  function reset() {
    Object.keys(fields).forEach(function (key) {
      fields[key].input.value = String(DEFAULTS[key]);
    });
    update();
  }

  Object.keys(fields).forEach(function (key) {
    fields[key].input.addEventListener('input', update);
  });
  byId('frets-down').addEventListener('click', function () { stepFrets(-1); });
  byId('frets-up').addEventListener('click', function () { stepFrets(1); });
  byId('reset').addEventListener('click', reset);

  update();
  // Browsers may restore typed values when the page comes back.
  window.addEventListener('pageshow', update);
})();
