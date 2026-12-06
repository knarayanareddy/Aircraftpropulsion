/* ============================================================================
   quiz.js — check-yourself engine with *reasoned* feedback.

   The point: guessing correctly must not look like understanding. Every option
   carries its own explanation of the reasoning, and the question can carry a
   small diagram that redraws to show the consequence of the option you picked.

   Declarative markup (no JS needed in the lesson):

   <div class="quiz" data-quiz="brayton-1"
        data-prompt="Efficiency depends on...">
     <div class="quiz__opts">
       <div class="quiz__opt" data-why-short="No." data-why="Full reasoning...">
         pressure ratio only
       </div>
       ...
     </div>
   </div>

   Optional per-option visual: data-figure="key" plus data-figure-args='{"PR":4}'
   and a matching renderer in window.QUIZ_FIGURES[key](args, svgEl).

   Also supports the older button.opt markup used by lessons 00-03.
   ========================================================================== */
(function () {
  const STORE = id => 'prop.quiz.' + id;

  function record(id, ok, chosen) {
    try {
      const k = STORE(id);
      const prev = JSON.parse(localStorage.getItem(k) || '{}');
      const n = (prev.n || 0) + 1;
      const right = (prev.right || 0) + (ok ? 1 : 0);
      localStorage.setItem(k, JSON.stringify({ n, right, lastOk: ok, lastChoice: chosen, at: Date.now() }));
      if (window.PropCite) window.PropCite.record('quiz', id, ok);
    } catch (e) { /* storage full or blocked */ }
  }

  // --- build the "why" panel for one chosen option -------------------------
  function whyPanel(quizEl, optEl, isRight) {
    const panel = quizEl.querySelector('.quiz__why');
    if (!panel) return;
    const short = optEl.getAttribute('data-why-short') || '';
    const long = optEl.getAttribute('data-why') || '';
    const verdict = isRight
      ? '<span class="qv qv--ok">Correct</span>'
      : '<span class="qv qv--no">Not quite</span>';

    const selectedText = optEl.cloneNode(true);
    selectedText.querySelectorAll('.quiz__opt-number').forEach(n => n.remove());
    panel.innerHTML =
      '<div class="quiz__why-head">' + verdict +
        '<span class="quiz__why-choice">you chose: <b>' + selectedText.textContent.trim() + '</b></span>' +
      '</div>' +
      (short ? '<p class="quiz__why-short">' + short + '</p>' : '') +
      (long ? '<div class="quiz__why-long">' + long + '</div>' : '');

    // optional consequence diagram
    const figKey = optEl.getAttribute('data-figure') || quizEl.getAttribute('data-figure');
    const figHost = quizEl.querySelector('.quiz__fig');
    if (figHost && !figKey) { figHost.hidden = true; figHost.innerHTML = ''; }
    if (figKey && figHost && window.QUIZ_FIGURES && window.QUIZ_FIGURES[figKey]) {
      let args = {};
      try { args = JSON.parse(optEl.getAttribute('data-figure-args') || '{}'); } catch (e) {}
      figHost.hidden = false;
      figHost.innerHTML = '';
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('viewBox', '0 0 320 150');
      svg.setAttribute('class', 'quiz__fig-svg');
      figHost.appendChild(svg);
      try { window.QUIZ_FIGURES[figKey](args, svg); } catch (e) { figHost.hidden = true; }
    }
    panel.hidden = false;
    panel.classList.toggle('is-right', isRight);
  }

  function initQuiz(q) {
    const id = q.getAttribute('data-quiz') || ('q' + Math.random().toString(36).slice(2, 7));
    const prompt = q.getAttribute('data-prompt');

    // new-style option divs
    let opts = [...q.querySelectorAll('.quiz__opt')];
    if (!opts.length) opts = [...q.querySelectorAll('.opt')];
    if (!opts.length) return;

    if (prompt) {
      const h = document.createElement('div');
      h.className = 'quiz__q';
      h.textContent = prompt;
      q.insertBefore(h, q.firstChild);
    }

    // the "why" panel + optional figure host, inserted once
    let why = q.querySelector('.quiz__why');
    if (!why) {
      why = document.createElement('div');
      why.className = 'quiz__why';
      why.hidden = true;
      q.appendChild(why);
    }
    if (!q.querySelector('.quiz__fig')) {
      const fig = document.createElement('div');
      fig.className = 'quiz__fig';
      fig.hidden = true;
      q.appendChild(fig);
    }

    opts.forEach((opt, index) => {
      // Explicit option numbers improve scanning and make discussion/feedback easier.
      // Keep the number out of the selected-answer text announced in the feedback panel.
      if (!opt.querySelector('.quiz__opt-number')) {
        const number = document.createElement('span');
        number.className = 'quiz__opt-number';
        number.textContent = String(index + 1) + '.';
        opt.insertBefore(number, opt.firstChild);
      }
      opt.classList.add('has-number');
      const right = opt.hasAttribute('data-ok') || opt.getAttribute('data-correct') === 'true';
      const isButton = opt.tagName === 'BUTTON';
      if (isButton) opt.type = 'button';
      else {
        opt.setAttribute('role', 'button');
        opt.tabIndex = 0;
      }

      opt.addEventListener('keydown', event => {
        if (!isButton && (event.key === 'Enter' || event.key === ' ')) {
          event.preventDefault();
          opt.click();
        }
      });
      opt.addEventListener('click', () => {
        if (q.dataset.answered) return;
        q.dataset.answered = '1';

        opts.forEach(o => {
          const oRight = o.hasAttribute('data-ok') || o.getAttribute('data-correct') === 'true';
          if (oRight) o.classList.add('is-right');
          if (o === opt && !right) o.classList.add('is-wrong');
          o.classList.add('is-locked');
          if (o.tagName === 'BUTTON') o.disabled = true;
        });

        // outcome badge
        const badge = document.createElement('div');
        badge.className = 'quiz__outcome ' + (right ? 'is-right' : 'is-wrong');
        badge.textContent = right ? 'Correct' : 'Incorrect — the marked answer is right';
        q.insertBefore(badge, why);

        whyPanel(q, opt, right);
        record(id, right, selectedText.textContent.trim().slice(0, 80));
      });
    });
  }

  function initAll() {
    document.querySelectorAll('.quiz').forEach(initQuiz);
    // progress summary for the page
    renderScore();
  }

  function renderScore() {
    const host = document.querySelector('[data-quiz-score]');
    if (!host) return;
    const quizzes = [...document.querySelectorAll('.quiz[data-answered]')];
    if (!quizzes.length) return;
    let right = 0;
    quizzes.forEach(q => { if (q.querySelector('.quiz__outcome.is-right')) right++; });
    host.textContent = right + ' / ' + quizzes.length + ' correct';
    host.hidden = false;
  }

  document.addEventListener('click', () => setTimeout(renderScore, 0));

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initAll);
  else initAll();

  window.PropQuiz = { initAll, renderScore };
})();
