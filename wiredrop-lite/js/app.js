/* WireDrop Lite screen: reads the form, asks WireMath, shows the answer. */
(function () {
  'use strict';

  var WireMath = window.WireMath;
  var DASH = '–';
  var NUMBER_FIELDS = ['voltage', 'current', 'length'];

  var ERROR_TEXT = {
    INVALID_VOLTAGE: 'Enter a voltage above 0.',
    INVALID_CURRENT: 'Enter a current above 0.',
    INVALID_LENGTH: 'Enter a length above 0.',
    VOLTAGE_OUT_OF_RANGE: 'Enter ' + WireMath.LIMITS.voltage + ' V or less.',
    CURRENT_OUT_OF_RANGE: 'Enter ' + WireMath.LIMITS.current + ' A or less.',
    LENGTH_OUT_OF_RANGE: 'Enter ' + WireMath.LIMITS.length + ' m or less.'
  };

  var STATUS_TEXT = {
    ok: 'Within 3%',
    warn: 'Over 3%, within 5%',
    fail: 'Over 5%'
  };

  function byId(id) {
    return document.getElementById(id);
  }

  function setText(id, text) {
    var node = byId(id);
    if (node.textContent !== text) node.textContent = text;
  }

  function parse(text) {
    return text.trim() === '' ? NaN : Number(text);
  }

  function describe(wire) {
    return wire.awg === null ? wire.label : wire.label + ' (' + wire.mm2 + ' mm²)';
  }

  // Keeps typed values short enough for the small wire drawing.
  function compact(value) {
    return String(Number(value.toPrecision(5)));
  }

  function targetInputs() {
    return Array.prototype.slice.call(document.querySelectorAll('input[name="target"]'));
  }

  function buildWireOptions() {
    var groups = [
      { label: 'AWG', wires: WireMath.WIRES.filter(function (w) { return w.awg !== null; }) },
      { label: 'Metric', wires: WireMath.WIRES.filter(function (w) { return w.awg === null; }) }
    ];
    groups.forEach(function (group) {
      var optgroup = document.createElement('optgroup');
      optgroup.label = group.label;
      group.wires.forEach(function (wire) {
        var option = document.createElement('option');
        option.value = wire.id;
        option.textContent = describe(wire);
        optgroup.appendChild(option);
      });
      byId('wire').appendChild(optgroup);
    });
  }

  function applyDefaults() {
    var defaults = WireMath.DEFAULTS;
    NUMBER_FIELDS.forEach(function (field) {
      byId(field).value = String(defaults[field]);
    });
    byId('wire').value = defaults.wireId;
    targetInputs().forEach(function (radio) {
      radio.checked = Number(radio.value) === defaults.targetPct;
    });
  }

  function readInputs() {
    var checked = targetInputs().filter(function (radio) { return radio.checked; })[0];
    return {
      voltage: parse(byId('voltage').value),
      current: parse(byId('current').value),
      length: parse(byId('length').value),
      wireId: byId('wire').value,
      targetPct: checked ? Number(checked.value) : NaN
    };
  }

  function showFieldError(badField, message) {
    NUMBER_FIELDS.forEach(function (field) {
      var isBad = field === badField;
      byId(field).setAttribute('aria-invalid', String(isBad));
      setText(field + '-error', isBad ? message : '');
      byId(field + '-error').hidden = !isBad;
    });
  }

  function showBadge(status, text) {
    byId('badge').setAttribute('data-status', status);
    setText('badge', text);
  }

  // Drawn thickness follows the real conductor diameter, so sizes compare fairly.
  function drawWire(mm2) {
    var diameterMm = 2 * Math.sqrt(mm2 / Math.PI);
    var height = (diameterMm * 1.7).toFixed(1) + 'px';
    byId('conductor-out').style.height = height;
    byId('conductor-back').style.height = height;
  }

  function showNothing(message) {
    ['run-source', 'run-load', 'out-pct', 'out-drop', 'out-end', 'out-min'].forEach(function (id) {
      setText(id, DASH);
    });
    setText('run-label', '');
    setText('out-min-note', '');
    showBadge('idle', message);
  }

  function showRecommendation(input, result) {
    var best = result.recommendation;
    if (!best.ok) {
      setText('out-min', 'None listed');
      setText('out-min-note', 'Even 4/0 AWG (107.2 mm²) drops too much. Shorten the run, lower the current or raise the voltage.');
      return;
    }
    setText('out-min', describe(best.wire));
    var note = 'Drops ' + best.dropPct.toFixed(2) + '%.';
    if (best.wire.awg === null && best.awgWire) {
      note += ' In AWG, use ' + describe(best.awgWire) + '.';
    }
    note += ' Your ' + result.wire.label +
      (result.meetsTarget ? ' meets the ' : ' misses the ') + input.targetPct + '% target.';
    setText('out-min-note', note);
  }

  function render() {
    var input = readInputs();
    var result = WireMath.calculate(input);
    var wire = WireMath.getWire(input.wireId);

    if (wire.ok) drawWire(wire.wire.mm2);
    if (!isNaN(input.targetPct)) {
      setText('min-title', 'Smallest copper size for ' + input.targetPct + '%');
    }

    if (!result.ok) {
      var message = ERROR_TEXT[result.error] || 'Check the inputs.';
      showFieldError(result.field, message);
      showNothing(message);
      return;
    }

    showFieldError(null, '');
    var end = result.exceedsSupply ? DASH : result.endV.toFixed(2) + ' V';
    setText('out-pct', result.dropPct.toFixed(2) + '%');
    setText('out-drop', result.dropV.toFixed(2) + ' V');
    setText('out-end', end);
    setText('run-source', compact(input.voltage) + ' V');
    setText('run-load', end);
    setText('run-label', compact(input.length) + ' m');
    showBadge(result.status, result.exceedsSupply
      ? 'Over 5%. The drop is more than the supply, so this load cannot run on this wire.'
      : STATUS_TEXT[result.status]);
    showRecommendation(input, result);
  }

  buildWireOptions();
  applyDefaults();

  byId('calc-form').addEventListener('input', render);
  byId('calc-form').addEventListener('change', render);
  byId('calc-form').addEventListener('submit', function (event) {
    event.preventDefault();
  });
  byId('reset').addEventListener('click', function () {
    applyDefaults();
    render();
  });
  // Browsers may restore earlier form values after this script has run.
  window.addEventListener('pageshow', render);

  render();
})();
