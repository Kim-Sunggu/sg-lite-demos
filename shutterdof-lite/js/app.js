/* ShutterDoF Lite - screen, inputs and output only. All maths lives in ExpoMath. */
(function () {
  'use strict';

  var core = window.ExpoMath;
  var CUSTOM = 'custom';
  var MESSAGES = {
    EMPTY: 'Enter a shutter speed, such as 1/125 or 2.',
    NOT_A_NUMBER: 'Use a fraction like 1/125 or seconds like 2.5.',
    NOT_POSITIVE: 'The shutter speed must be longer than 0 seconds.',
    DIVIDE_BY_ZERO: 'A fraction cannot be divided by 0. Try 1/125.',
    OUT_OF_RANGE: 'Enter a speed between 1/100000 s and 3600 s (1 hour).',
    INVALID_STOPS: 'Choose an ND filter from the list.',
    STOPS_OUT_OF_RANGE: 'Choose an ND filter from the list.'
  };

  var form = document.getElementById('calc-form');
  var presetSelect = document.getElementById('shutter-preset');
  var shutterInput = document.getElementById('shutter-input');
  var shutterError = document.getElementById('shutter-error');
  var ndSelect = document.getElementById('nd-select');
  var timeOutput = document.getElementById('result-time');
  var stopsOutput = document.getElementById('result-stops');
  var exactOutput = document.getElementById('result-exact');
  var factorOutput = document.getElementById('result-factor');
  var wedge = document.getElementById('wedge');
  var patches = [];

  function stopsLabel(stops) {
    return stops + (stops === 1 ? ' stop' : ' stops');
  }

  function addOption(select, value, label) {
    var option = document.createElement('option');
    option.value = value;
    option.textContent = label;
    select.appendChild(option);
  }

  function buildControls() {
    var i, patch;
    core.SHUTTER_PRESETS.forEach(function (preset) {
      addOption(presetSelect, preset.value, preset.label);
    });
    addOption(presetSelect, CUSTOM, 'Custom');
    core.ND_PRESETS.forEach(function (nd) {
      addOption(ndSelect, String(nd.stops), nd.name + ' (' + stopsLabel(nd.stops) + ')');
    });
    for (i = 0; i <= core.LIMITS.maxStops; i += 1) {
      patch = document.createElement('span');
      patch.style.setProperty('--level', String((100 - i * 9) / 100));
      wedge.appendChild(patch);
      patches.push(patch);
    }
    presetSelect.value = core.DEFAULTS.shutter;
    shutterInput.value = core.DEFAULTS.shutter;
    ndSelect.value = String(core.DEFAULTS.stops);
  }

  function syncPreset() {
    var parsed = core.parseShutter(shutterInput.value);
    var match = parsed.ok ? core.SHUTTER_PRESETS.filter(function (preset) {
      return Math.abs(preset.seconds - parsed.seconds) < 1e-9;
    })[0] : null;
    presetSelect.value = match ? match.value : CUSTOM;
  }

  function showWedge(stops) {
    patches.forEach(function (patch, index) {
      patch.classList.toggle('is-on', stops !== null && index <= stops);
      patch.classList.toggle('is-last', index === stops);
    });
  }

  function render() {
    var result = core.calculateExposure({
      shutter: shutterInput.value,
      stops: Number(ndSelect.value)
    });

    shutterInput.setAttribute('aria-invalid', String(!result.ok));
    shutterError.textContent = result.ok ? '' : (MESSAGES[result.error] || MESSAGES.NOT_A_NUMBER);
    timeOutput.textContent = result.ok ? result.display : '–';
    timeOutput.classList.toggle('is-empty', !result.ok);
    timeOutput.classList.toggle('is-long', result.ok && result.display.length > 8);
    stopsOutput.textContent = result.ok ? stopsLabel(result.totalStops) : '–';
    exactOutput.textContent = result.ok ? result.exact : '–';
    factorOutput.textContent = result.ok ? '×' + result.factor.toLocaleString('en-US') : '–';
    showWedge(result.ok ? result.totalStops : null);
  }

  buildControls();
  render();

  presetSelect.addEventListener('change', function () {
    if (presetSelect.value === CUSTOM) {
      shutterInput.focus();
      shutterInput.select();
      return;
    }
    shutterInput.value = presetSelect.value;
    render();
  });
  shutterInput.addEventListener('input', function () {
    syncPreset();
    render();
  });
  ndSelect.addEventListener('change', render);
  form.addEventListener('submit', function (event) {
    event.preventDefault();
  });
})();
