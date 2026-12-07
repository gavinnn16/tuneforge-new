/* Required TuneForge branding core. Removing this module disables the TuneForge settings UI. */
(function (W, D) {
  'use strict';
  var T = W.TuneForge || (W.TuneForge = {});
  T.brandingCore = {
    createFooter: function (doc, makeElement) {
      var footer = makeElement('div', 'flex:none;margin-top:10px;padding-top:8px;border-top:1px solid #303030;text-align:center');
      footer.appendChild(makeElement('div', 'font:600 10px sans-serif;color:#888;letter-spacing:.2px', 'TuneForge'));
      return footer;
    }
  };
})(window, document);
