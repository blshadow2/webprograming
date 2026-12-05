(() => {
  const sections = new Map();

  window.Deck = {
    registerSection(section) {
      sections.set(section.id, section);
    }
  };

  document.addEventListener('DOMContentLoaded', () => {
    const slides = [...sections.values()]
      .sort((a, b) => a.order - b.order || a.id.localeCompare(b.id))
      .flatMap(section => section.slides.map(slide => ({ ...slide, section })));
    if (!slides.length) return;

    const byId = id => document.getElementById(id);
    const stage = byId('stage');
    const panel = byId('slide');
    const overview = byId('overview');
    const timer = byId('timer');
    const notes = byId('notes');
    let startedAt = performance.now();
    const sectionTimes = new Map();
    let sectionStartedAt = startedAt;
    let activeSection;
    let index = -1;
    let step = 0;
    let digits = '';
    let presenter;

    function resize() {
      stage.style.setProperty('--scale', Math.min(innerWidth / 1280, innerHeight / 720));
    }

    function formatTime(ms) {
      const seconds = Math.floor(ms / 1000);
      return [Math.floor(seconds / 60), seconds % 60]
        .map(value => String(value).padStart(2, '0')).join(':');
    }

    function updateTimer() {
      if (!activeSection || (timer.hidden && !presenterOpen())) return;
      const now = performance.now();
      const elapsed = (sectionTimes.get(activeSection.id) ?? 0) + now - sectionStartedAt;
      const budget = activeSection.minutes > 0 ? ` / ${formatTime(activeSection.minutes * 60000)}` : '';
      const text = `전체 ${formatTime(now - startedAt)} · ${activeSection.title} ${formatTime(elapsed)}${budget}`;
      timer.textContent = text;
      if (presenterOpen()) presenter.parts.timer.textContent = text;
    }

    function restartTimer() {
      startedAt = sectionStartedAt = performance.now();
      sectionTimes.clear();
      updateTimer();
    }

    function presenterOpen() {
      return Boolean(presenter && !presenter.window.closed);
    }

    // 창을 직접 채우므로 file://로 연 덱에서도 동작합니다. 다시 부르면 같은 창을 새로 채웁니다.
    function openPresenter() {
      const popup = window.open('', 'deck-presenter', 'width=960,height=720');
      if (!popup) {
        alert('발표자 창이 차단되었습니다. 주소창에서 팝업을 허용한 뒤 P를 다시 누르세요.');
        return;
      }
      const doc = popup.document;
      doc.open();
      doc.write(`<!doctype html>
        <html lang="ko">
        <head><meta charset="utf-8"><title>발표자 창</title></head>
        <body class="presenter">
          <header>
            <p id="position"></p>
            <p id="timer"></p>
            <h1 id="title"></h1>
          </header>
          <main id="script" aria-label="대본"></main>
          <footer>
            <p id="next"></p>
            <button id="restart" type="button">타이머 다시 시작</button>
            <button id="back" type="button">이전</button>
            <button id="forward" type="button">다음</button>
          </footer>
        </body>
        </html>`);
      doc.close();
      const style = doc.createElement('link');
      style.rel = 'stylesheet';
      style.href = document.querySelector('link[rel="stylesheet"]').href;
      doc.head.append(style);
      const parts = Object.fromEntries([...doc.querySelectorAll('[id]')].map(element => [element.id, element]));
      parts.restart.addEventListener('click', restartTimer);
      parts.back.addEventListener('click', () => move(-1));
      parts.forward.addEventListener('click', () => move(1));
      doc.addEventListener('keydown', handleKey);
      presenter = { window: popup, parts };
      notes.hidden = true;
      timer.hidden = true;
      updatePresenter();
      updateTimer();
      popup.focus();
    }

    // 노트의 "약 N초."는 위 줄로 빼고, 나머지는 ▶마다 한 줄로 나눠 지금 단계의 줄을 밝게 표시합니다.
    function updatePresenter() {
      if (!presenterOpen()) return;
      const { parts } = presenter;
      const slide = slides[index];
      const [, duration, script] = /^(약 \d+초)\.\s*([\s\S]*)$/.exec(slide.notes ?? '') ??
        [, '', slide.notes || '발표자 노트가 없습니다.'];
      parts.position.textContent = [
        slide.section.title, `${index + 1} / ${slides.length}`, `단계 ${step} / ${slide.steps ?? 0}`, duration
      ].filter(Boolean).join(' · ');
      parts.title.textContent = slide.title;
      parts.next.textContent = slides[index + 1] ? `다음 장: ${slides[index + 1].title}` : '마지막 장';
      const lines = script.split('▶').map((text, position) => {
        const line = parts.script.ownerDocument.createElement('p');
        line.textContent = `${position ? '▶ ' : ''}${text.trim()}`;
        return line;
      });
      const current = lines[Math.min(step, lines.length - 1)];
      current.setAttribute('aria-current', 'step');
      parts.script.replaceChildren(...lines);
      current.scrollIntoView({ block: 'center' });
    }

    function applyStep(nextStep) {
      Anim.cancelWithin(panel);
      step = nextStep;
      slides[index].onStep?.(panel, step);
      updatePresenter();
    }

    function show(nextIndex, nextStep = 0) {
      const bounded = Math.max(0, Math.min(nextIndex, slides.length - 1));
      if (bounded !== index) {
        Anim.cancelWithin(panel);
        index = bounded;
        const slide = slides[index];
        const section = slide.section;
        if (activeSection !== section) {
          const now = performance.now();
          if (activeSection) {
            const id = activeSection.id;
            sectionTimes.set(id, (sectionTimes.get(id) ?? 0) + now - sectionStartedAt);
          }
          activeSection = section;
          sectionStartedAt = now;
        }
        stage.classList.toggle('slide-spotlight', slides[index - 1]?.section !== section);
        panel.setAttribute('aria-label', slide.title);
        panel.innerHTML = slide.html ?? '';
        slide.render?.(panel);
        byId('part').textContent = section.title;
        byId('number').textContent = `${index + 1} / ${slides.length}`;
        const progress = byId('progress');
        progress.max = slides.length;
        progress.value = index + 1;
        notes.textContent = slide.notes || '발표자 노트가 없습니다.';
        const hash = `#slide-${index + 1}`;
        if (location.hash !== hash) history.replaceState(null, '', hash);
        updateTimer();
      }
      applyStep(nextStep);
    }

    function move(direction) {
      if (direction > 0) {
        if (step < (slides[index].steps ?? 0)) applyStep(step + 1);
        else if (index < slides.length - 1) show(index + 1);
      } else if (step > 0) {
        applyStep(step - 1);
      } else if (index > 0) {
        show(index - 1, slides[index - 1].steps ?? 0);
      }
    }

    function readHash() {
      const match = /^#slide-(\d+)$/.exec(location.hash);
      show(match ? Number(match[1]) - 1 : 0);
      const hash = `#slide-${index + 1}`;
      if (location.hash !== hash) history.replaceState(null, '', hash);
    }

    function toggleOverview() {
      if (overview.open) {
        overview.close();
        return;
      }
      const buttons = byId('slide-list').querySelectorAll('button');
      for (const [position, button] of buttons.entries()) {
        if (position === index) button.setAttribute('aria-current', 'true');
        else button.removeAttribute('aria-current');
      }
      overview.showModal();
      buttons[index].focus();
    }

    for (const [position, slide] of slides.entries()) {
      const item = document.createElement('li');
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = slide.title;
      button.addEventListener('click', () => {
        overview.close();
        show(position);
      });
      item.append(button);
      byId('slide-list').append(item);
    }

    byId('close-overview').addEventListener('click', () => overview.close());
    stage.addEventListener('click', event => {
      if (overview.open || event.target.closest('dialog, button, a, input, label, select, textarea')) return;
      if (!window.getSelection().isCollapsed) return;
      digits = '';
      move(1);
    });

    function handleKey(event) {
      if (event.ctrlKey || event.metaKey || event.altKey || event.isComposing) return;
      const key = event.key.toLowerCase();
      if (key === 'o') {
        event.preventDefault();
        digits = '';
        toggleOverview();
        return;
      }
      if (overview.open || event.target.closest('input, textarea, select, [contenteditable]')) return;
      if (key === ' ' && event.target.closest('button, a')) return;
      if (/^\d$/.test(key)) {
        digits += key;
        return;
      }
      const target = digits;
      digits = '';
      switch (key) {
        case 'arrowright':
        case ' ': move(1); break;
        case 'arrowleft': move(-1); break;
        case 'home': show(0); break;
        case 'end': show(slides.length - 1); break;
        case 'enter':
          if (!target) return;
          show(Number(target) - 1);
          break;
        case 'p': openPresenter(); break;
        case 'n':
          if (!presenterOpen()) notes.hidden = !notes.hidden;
          break;
        case 't':
          if (presenterOpen()) break;
          timer.hidden = !timer.hidden;
          updateTimer();
          break;
        default: return;
      }
      event.preventDefault();
    }

    document.addEventListener('keydown', handleKey);
    addEventListener('pagehide', () => presenter?.window.close());
    addEventListener('resize', resize);
    addEventListener('hashchange', readHash);
    resize();
    readHash();
    setInterval(updateTimer, 250);
  });
})();
