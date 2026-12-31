/* Screen, input and display only. All math lives in js/core/opticsMath.js. */
(function () {
  'use strict';

  var optics = window.OpticsMath;
  var FIELDS = ['aperture', 'focalLength', 'eyepiece', 'afov'];
  var UNITS = { aperture: 'mm', focalLength: 'mm', eyepiece: 'mm', afov: '°' };
  var EMPTY_RESULT = '–';

  function byId(id) { return document.getElementById(id); }

  /* prefix and unit frame the number; formula shows while a value is missing. */
  var READOUTS = [
    {
      id: 'magnification', needs: ['focalLength', 'eyepiece'], unit: '×',
      formula: 'telescope focal length ÷ eyepiece',
      run: function (v) { return optics.magnification(v.focalLength, v.eyepiece); },
      working: function (v) { return v.focalLength + ' ÷ ' + v.eyepiece; }
    },
    {
      id: 'trueField', needs: ['afov', 'focalLength', 'eyepiece'], unit: '°',
      formula: 'apparent field ÷ magnification',
      run: function (v) { return optics.trueField(v.afov, v.focalLength, v.eyepiece); },
      working: function (v) { return v.afov + ' ÷ (' + v.focalLength + ' ÷ ' + v.eyepiece + ')'; }
    },
    {
      id: 'exitPupil', needs: ['aperture', 'focalLength', 'eyepiece'], unit: ' mm',
      formula: 'aperture ÷ magnification',
      run: function (v) { return optics.exitPupil(v.aperture, v.focalLength, v.eyepiece); },
      working: function (v) { return v.aperture + ' ÷ (' + v.focalLength + ' ÷ ' + v.eyepiece + ')'; }
    },
    {
      id: 'focalRatio', needs: ['focalLength', 'aperture'], prefix: 'f/', unit: '',
      formula: 'telescope focal length ÷ aperture',
      run: function (v) { return optics.focalRatio(v.focalLength, v.aperture); },
      working: function (v) { return v.focalLength + ' ÷ ' + v.aperture; }
    }
  ];

  function errorMessage(field, code) {
    switch (code) {
      case 'EMPTY': return 'Enter a value.';
      case 'AMBIGUOUS_COMMA': return 'Leave out the comma: type 1200, or 1.2.';
      case 'NOT_POSITIVE': return 'Enter a value above 0.';
      case 'OUT_OF_RANGE':
        return 'Enter ' + optics.LIMITS[field] + (field === 'afov' ? '' : ' ') + UNITS[field] + ' or less.';
      default: return 'Use digits only, for example 25 or 12.5.';
    }
  }

  function readField(field) {
    var parsed = optics.parseInput(byId(field).value);
    return parsed.ok ? optics.validateInput(field, parsed.value) : parsed;
  }

  function showFieldState(field, state) {
    var input = byId(field);
    var message = state.ok ? '' : errorMessage(field, state.error);
    var box = byId(field + '-error');
    if (box.textContent !== message) { box.textContent = message; }
    if (state.ok) {
      input.removeAttribute('aria-invalid');
    } else {
      input.setAttribute('aria-invalid', 'true');
    }
  }

  var announceTimer = null;
  function announce(text) {
    clearTimeout(announceTimer);
    announceTimer = setTimeout(function () { byId('announcer').textContent = text; }, 700);
  }

  function update() {
    var values = {};
    var outOfRange = false;
    var spoken = [];

    FIELDS.forEach(function (field) {
      var state = readField(field);
      if (state.ok) { values[field] = state.value; }
      showFieldState(field, state);
    });

    READOUTS.forEach(function (readout) {
      var ready = readout.needs.every(function (field) { return field in values; });
      var result = ready ? readout.run(values) : { ok: false, error: 'WAITING' };
      if (ready && !result.ok) { outOfRange = true; }

      byId(readout.id + '-value').textContent = result.ok ? result.text : EMPTY_RESULT;
      byId(readout.id + '-unit').textContent = result.ok ? readout.unit : '';
      byId(readout.id + '-working').textContent = result.ok ? readout.working(values) : readout.formula;
      if (readout.prefix) {
        byId(readout.id + '-prefix').textContent = result.ok ? readout.prefix : '';
      }
      if (result.ok) {
        spoken.push(byId(readout.id + '-label').textContent + ' ' + (readout.prefix || '') + result.text + readout.unit);
      }
    });

    byId('range-note').hidden = !outOfRange;
    announce(spoken.length ? spoken.join(', ') : 'No results. Check the values you entered.');
  }

  function reset() {
    FIELDS.forEach(function (field) { byId(field).value = String(optics.DEFAULTS[field]); });
    update();
  }

  if (!optics) {
    byId('load-error').hidden = false;
    return;
  }

  FIELDS.forEach(function (field) {
    byId(field).addEventListener('input', update);
    byId(field).addEventListener('focus', function (event) { event.target.select(); });
  });
  byId('reset').addEventListener('click', reset);
  // A page restored from the back/forward cache can bring old input text with it.
  window.addEventListener('pageshow', update);
  update();
})();
