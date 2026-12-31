/* SpoolCost Lite - screen, input and display only. All math lives in core/costMath.js. */
(function () {
  'use strict';

  var CostMath = window.CostMath;
  var NO_VALUE = '\u2013';

  var form = document.getElementById('calculator');
  var resetButton = document.getElementById('reset');
  var spoolHub = document.getElementById('spool-hub');
  var hourlyNote = document.getElementById('hourly-note');
  var outputs = {
    totalCost: document.getElementById('out-total'),
    materialCost: document.getElementById('out-material'),
    electricityCost: document.getElementById('out-electricity'),
    costPerHour: document.getElementById('out-hourly')
  };

  function inputFor(field) { return document.getElementById(field); }
  function errorFor(field) { return document.getElementById(field + '-error'); }

  function formatNumber(value) {
    return value.toLocaleString('en-US', { maximumFractionDigits: 2 });
  }

  function formatMoney(value) {
    return '$' + value.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
  }

  function errorMessage(result) {
    switch (result.error) {
      case 'EMPTY': return 'Enter a number. Use 0 if it doesn\u2019t apply.';
      case 'NEGATIVE': return 'Use 0 or more.';
      case 'OUT_OF_RANGE': return 'Use ' + formatNumber(CostMath.LIMITS[result.field]) + ' or less.';
      case 'AMBIGUOUS_COMMA': return 'Leave out the thousands comma, like 1000.';
      default: return 'Use digits only, like ' + CostMath.DEFAULTS[result.field] + '.';
    }
  }

  function showFieldState(field, result) {
    var input = inputFor(field);
    var message = errorFor(field);
    if (result.ok) {
      input.removeAttribute('aria-invalid');
      message.textContent = '';
    } else {
      input.setAttribute('aria-invalid', 'true');
      message.textContent = errorMessage(result);
    }
  }

  function showAmount(name, value) {
    var text = value === null ? NO_VALUE : formatMoney(value);
    outputs[name].textContent = text;
    outputs[name].classList.toggle('is-long', text.length > 9);
  }

  function render() {
    var values = {};
    var allValid = true;

    CostMath.FIELDS.forEach(function (field) {
      var parsed = CostMath.parseField(field, inputFor(field).value);
      showFieldState(field, parsed);
      if (parsed.ok) { values[field] = parsed.value; } else { allValid = false; }
    });

    var result = allValid ? CostMath.calculate(values) : { ok: false };

    Object.keys(outputs).forEach(function (name) {
      showAmount(name, result.ok ? result[name] : null);
    });

    if (!result.ok) {
      hourlyNote.textContent = 'Fix the highlighted fields to see the cost.';
    } else if (result.costPerHour === null) {
      hourlyNote.textContent = 'Enter a print time above 0 to see the hourly average.';
    } else {
      hourlyNote.textContent = '';
    }

    // The spool turns as filament is used: one full turn per 250 g.
    if (values.grams !== undefined) {
      spoolHub.style.transform = 'rotate(' + (-values.grams * 360 / 250) + 'deg)';
    }
  }

  function resetToDefaults() {
    CostMath.FIELDS.forEach(function (field) {
      inputFor(field).value = String(CostMath.DEFAULTS[field]);
    });
    render();
  }

  form.addEventListener('input', render);
  form.addEventListener('submit', function (event) { event.preventDefault(); });
  resetButton.addEventListener('click', resetToDefaults);
  // Some browsers restore typed values after Back or Reload.
  window.addEventListener('pageshow', render);

  render();
})();
