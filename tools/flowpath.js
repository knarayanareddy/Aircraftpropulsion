/* Accessible, qualitative turbofan flow-path explorer. Schematic only; no engine map/performance model. */
(function () {
  const descriptions = {
    fan: 'Fan · The fan adds momentum to a large airflow and divides it into core flow and bypass flow. In a high-bypass turbofan, most inlet air goes around the core.',
    compressor: 'Core compressor · A series of rotating and stationary blade rows raises the core air pressure and temperature before combustion. The turbine supplies its shaft power.',
    combustor: 'Combustor · Fuel is added and burned in the compressed core stream. Temperature rises; real combustors also incur a total-pressure loss. The bypass stream does not pass through the combustor.',
    turbine: 'Turbine · Hot core gas expands through turbine stages. The turbine extracts enough shaft work to drive the compressor and fan; the remaining energy leaves with the core exhaust.',
    nozzle: 'Nozzles · Core and bypass streams are accelerated and produce momentum thrust. Their exact mixing and pressure thrust depend on engine design and operating condition; this schematic is not a performance calculation.'
  };
  function selectPart(part) {
    if (!descriptions[part]) return;
    const text = document.getElementById('flowPartExplain');
    if (text) text.textContent = descriptions[part];
    document.querySelectorAll('[data-flow-part]').forEach(el => {
      const active = el.getAttribute('data-flow-part') === part;
      el.classList.toggle('is-selected', active);
      if (el.matches('button')) el.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
  }
  function setMode(mode) {
    const svg = document.getElementById('turbofanSvg');
    if (!svg || !['both', 'core', 'bypass'].includes(mode)) return;
    svg.setAttribute('data-flow-mode', mode);
    document.querySelectorAll('.flow__mode').forEach(btn => {
      const active = btn.dataset.flowMode === mode;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
  }
  function init() {
    if (!document.getElementById('turbofanSvg')) return;
    document.querySelectorAll('[data-flow-part]').forEach(el => {
      const activate = () => selectPart(el.getAttribute('data-flow-part'));
      el.addEventListener('click', activate);
      if (el.tagName.toLowerCase() === 'g') {
        el.addEventListener('keydown', ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); activate(); } });
      }
    });
    document.querySelectorAll('.flow__mode').forEach(btn => btn.addEventListener('click', () => setMode(btn.dataset.flowMode)));
    document.querySelectorAll('.flow__component').forEach(btn => btn.addEventListener('click', () => selectPart(btn.dataset.flowPart)));
    setMode('both'); selectPart('fan');
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  window.PropFlowPath = { selectPart, setMode };
})();
