const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { mkdir, writeFile } = require('node:fs/promises');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');


const expectedParts = [
  ['intro', 0, '소개', 4, 20 / 60],
  ['closing', 10, '질의응답', 1, 5 / 60],
  ['architecture', 20, '부록: 구조와 기본 기능', 5, 0],
  ['features', 30, '부록: 고유 기능', 6, 0],
  ['recent', 40, '부록: 최근 기능', 2, 0]
];

function observeSections() {
  window.registeredSections = new Map();
  Object.defineProperty(window, 'Deck', {
    configurable: true,
    set(deck) {
      Object.defineProperty(window, 'Deck', { value: deck });
      const register = deck.registerSection.bind(deck);
      deck.registerSection = section => {
        window.registeredSections.set(section.id, section);
        register(section);
      };
    }
  });

  if (location.search === '?test=appendix') {
    document.addEventListener('DOMContentLoaded', () => {
      Deck.registerSection({
        id: 'test-appendix',
        order: 1000,
        title: '검사용 부록',
        minutes: 0,
        slides: [{
          title: '단계 복원 검사',
          html: '<div class="slide-layout"><header class="slide-header"><h2>단계 복원 검사</h2></header><div class="slide-body"><p></p></div></div>',
          notes: '질의응답용.',
          steps: 2,
          onStep(el, step) {
            el.querySelector('p').textContent = '상태 ' + step;
          }
        }, {
          title: '다음 장',
          html: '<div class="slide-layout"><header class="slide-header"><h2>다음 장</h2></header><div class="slide-body"><p>본문</p></div></div>',
          notes: '질의응답용.'
        }]
      });
    });
  }
}

function slideLayoutProblems() {
  const problems = [];
  const slide = document.querySelector('#slide');
  const bounds = slide.getBoundingClientRect();
  const overflows = (rect, limit) => rect.left < limit.left - 1 || rect.top < limit.top - 1 ||
    rect.right > limit.right + 1 || rect.bottom > limit.bottom + 1;

  for (const element of [slide, ...slide.querySelectorAll('*')]) {
    if (!(element instanceof HTMLElement) || !element.clientWidth || !element.clientHeight) continue;
    const style = getComputedStyle(element);
    const overflowsX = style.overflowX !== 'visible' && element.scrollWidth > element.clientWidth + 1;
    const overflowsY = style.overflowY !== 'visible' && element.scrollHeight > element.clientHeight + 1;
    if (overflowsX || overflowsY) {
      problems.push('요소 넘침: ' + (element.className || element.tagName));
    }
  }

  const textNodes = document.createTreeWalker(slide, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  for (let node = textNodes.nextNode(); node; node = textNodes.nextNode()) {
    const parent = node.parentElement;
    if (!node.textContent.trim() || getComputedStyle(parent).visibility !== 'visible') continue;
    range.selectNodeContents(node);

    for (const rect of range.getClientRects()) {
      if (overflows(rect, bounds)) {
        problems.push('슬라이드 밖 글자: ' + node.textContent.trim());
        break;
      }
      for (let ancestor = parent; ancestor !== slide; ancestor = ancestor.parentElement) {
        if (!(ancestor instanceof HTMLElement) || !ancestor.clientWidth || !ancestor.clientHeight) continue;
        const style = getComputedStyle(ancestor);
        const box = ancestor.getBoundingClientRect();
        const containsText = ancestor.matches('.slide-body, .feature-card, .small-card');
        const clipsX = (containsText || style.overflowX !== 'visible') &&
          (rect.left < box.left - 1 || rect.right > box.right + 1);
        const clipsY = (containsText || style.overflowY !== 'visible') &&
          (rect.top < box.top - 1 || rect.bottom > box.bottom + 1);
        if (clipsX || clipsY) {
          problems.push('요소에 잘린 글자: ' + node.textContent.trim());
          break;
        }
      }
    }
  }

  for (const label of slide.querySelectorAll('.anim-node-label, .anim-edge-label')) {
    const fontSize = parseFloat(getComputedStyle(label).fontSize) * label.getScreenCTM().a;
    const rect = label.getBoundingClientRect();
    const nodeBox = label.closest('.anim-node')?.querySelector('rect').getBoundingClientRect();
    if (fontSize < 14 || overflows(rect, nodeBox ?? bounds)) problems.push('그림 라벨: ' + label.textContent);
  }
  return problems;
}

function agendaLayout() {
  const agenda = document.querySelector('ol.agenda');
  const body = agenda.parentElement.getBoundingClientRect();
  const list = agenda.getBoundingClientRect();
  return {
    fillsBody: body.top === list.top && body.bottom === list.bottom,
    rows: [...agenda.children].map(item => {
      const { top, height } = item.getBoundingClientRect();
      return { top, height };
    })
  };
}

function boxedSlideElements() {
  return [...document.querySelectorAll('#slide *')].filter(element => {
    const style = getComputedStyle(element);
    const hasFill = style.backgroundColor !== 'rgba(0, 0, 0, 0)' || style.backgroundImage !== 'none';
    const borders = [style.borderTopWidth, style.borderRightWidth, style.borderBottomWidth, style.borderLeftWidth];
    if (element.matches('.agenda > li')) {
      return hasFill || borders.some((width, side) => width !== (side === 2 ? '1px' : '0px'));
    }
    const allowsFill = element.matches('.badge-pill') && style.backgroundImage === 'none';
    return element.matches('.feature-card') || borders.some(width => parseFloat(width) > 0) ||
      (hasFill && !allowsFill);
  }).map(element => element.tagName + ' ' + element.className);
}

async function main() {
  const [, , binary, ...chromeFlags] = process.argv;
  assert(binary, 'Chrome 실행 파일 경로를 입력하세요.');

  const chrome = spawn(binary, [
    ...chromeFlags, '--headless', '--disable-gpu', '--no-first-run', '--disable-background-networking',
    '--remote-debugging-pipe'
  ], { stdio: ['ignore', 'ignore', 'inherit', 'pipe', 'pipe'] });
  const [input, output] = chrome.stdio.slice(3);
  const pending = new Map();
  const events = [];
  let messageId = 0;
  let buffer = '';
  let chromeError;
  const timeout = setTimeout(() => {
    chrome.kill();
    console.error('Chrome 테스트 시간 초과');
    process.exitCode = 1;
  }, 55000);

  function failPending(error) {
    chromeError = error;
    for (const { reject } of pending.values()) reject(error);
    pending.clear();
  }

  chrome.on('error', failPending);
  chrome.on('exit', (code, signal) => failPending(new Error('Chrome 종료: ' + (code ?? signal))));
  input.on('error', failPending);
  output.setEncoding('utf8');
  output.on('data', data => {
    buffer += data;
    let end;
    while ((end = buffer.indexOf('\0')) !== -1) {
      const message = JSON.parse(buffer.slice(0, end));
      buffer = buffer.slice(end + 1);
      if (!message.id) {
        events.push(message);
        continue;
      }
      const request = pending.get(message.id);
      if (!request) continue;
      pending.delete(message.id);
      if (message.error) request.reject(new Error(message.error.message));
      else request.resolve(message.result);
    }
  });

  function call(method, params, sessionId) {
    if (chromeError) return Promise.reject(chromeError);
    return new Promise((resolve, reject) => {
      const id = ++messageId;
      pending.set(id, { resolve, reject });
      input.write(JSON.stringify({ id, method, params, sessionId }) + '\0');
    });
  }

  try {
    const { targetId } = await call('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await call('Target.attachToTarget', { targetId, flatten: true });
    const page = (method, params) => call(method, params, sessionId);
    const run = async expression => {
      const { result, exceptionDetails } = await page('Runtime.evaluate', {
        expression, awaitPromise: true, returnByValue: true
      });
      assert(!exceptionDetails, exceptionDetails?.exception?.description ?? exceptionDetails?.text);
      return result.value;
    };
    const setViewport = (width, height) => page('Emulation.setDeviceMetricsOverride', {
      width, height, deviceScaleFactor: 1, mobile: false
    });
    const key = async (value, code = value, windowsVirtualKeyCode) => {
      await page('Input.dispatchKeyEvent', { type: 'keyDown', key: value, code, windowsVirtualKeyCode });
      await page('Input.dispatchKeyEvent', { type: 'keyUp', key: value, code, windowsVirtualKeyCode });
    };
    const jump = async index => {
      for (const digit of String(index)) await key(digit, 'Digit' + digit, 48 + Number(digit));
      await key('Enter', 'Enter', 13);
    };
    const slideNumber = () => run("document.querySelector('#number').textContent");
    const slideText = () => run("document.querySelector('#slide').textContent.trim()");
    const texts = selector => run(`[...document.querySelectorAll(${JSON.stringify(selector)})]
      .map(element => element.textContent.trim())`);
    const expectNumber = async (index, total) => {
      assert.equal(await slideNumber(), index + ' / ' + total);
    };
    const loadEvents = () => events.filter(event => event.method === 'Page.loadEventFired').length;
    const load = async (method, params) => {
      const previous = loadEvents();
      const result = await page(method, params);
      assert(!result.errorText, result.errorText);
      for (let attempt = 0; loadEvents() === previous; attempt++) {
        if (chromeError) throw chromeError;
        assert(attempt < 100, '덱을 불러오는 데 시간이 초과됐습니다.');
        await new Promise(resolve => setTimeout(resolve, 50));
      }
      await run('document.fonts.ready.then(() => true)');
    };
    const settleAnimations = () => run(`(async () => {
      const slide = document.querySelector('#slide');
      while (true) {
        await new Promise(resolve => requestAnimationFrame(resolve));
        const animations = slide.getAnimations({ subtree: true })
          .filter(animation => animation.playState === 'running' &&
            Number.isFinite(animation.effect.getComputedTiming().endTime));
        if (!animations.length) return;
        await Promise.allSettled(animations.map(animation => animation.finished));
      }
    })()`);

    await page('Runtime.enable');
    await page('Page.enable');
    await page('Network.enable');
    await page('Network.emulateNetworkConditions', {
      offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0
    });
    await page('Page.addScriptToEvaluateOnNewDocument', { source: '(' + observeSections + ')()' });
    const url = pathToFileURL(resolve(__dirname, '../index.html')).href;
    await setViewport(1280, 720);
    await load('Page.navigate', { url });

    const parts = await run(`[...registeredSections.values()].sort((a, b) => a.order - b.order)
      .map(({ id, order, title, minutes, slides }) => ({
        id, order, title, minutes, slides: slides.map(({ title, steps = 0, notes }) => ({ title, steps, notes }))
      }))`);
    assert.deepEqual(parts.map(({ id, order, title, minutes, slides }) => [id, order, title, slides.length, minutes]),
      expectedParts, '파트 순서, 장 수, 시간 배분');
    const allSlides = parts.flatMap(part => part.slides);
    const total = allSlides.length;
    for (const part of parts) {
      let noteSeconds = 0;
      for (const slide of part.slides) {
        if (part.minutes === 0) {
          assert.match(slide.notes, /^질의응답용\./, slide.title);
        } else {
          const duration = /^약 ([1-9]\d*)초\./.exec(slide.notes);
          assert(duration, slide.title + ' 노트는 "약 N초."로 시작해야 합니다.');
          noteSeconds += Number(duration[1]);
        }
      }
      assert.equal(noteSeconds, part.minutes * 60, part.title + ' 노트 시간 합계');
    }
    const mainSlides = allSlides.slice(0, 5);
    assert.deepEqual(mainSlides.map(slide => slide.title),
      ['음악 플레이리스트 서비스', '주제', '고유 기능', '데모', '질의응답'], '본 발표의 장 순서');
    assert.deepEqual(mainSlides.map(slide => /^약 (\d+)초\./.exec(slide.notes)?.[1]),
      ['2', '7', '7', '4', '5'], '본 발표의 장별 시간');

    await expectNumber(1, total);
    assert.deepEqual(await texts('#slide .badge-pill, #slide h1, .cover-line .lede'), [
      '고급웹프로그래밍',
      '음악 플레이리스트 서비스',
      '플레이리스트 정렬 · 리뷰 · 취향 추천'
    ]);
    const [coverDate] = await texts('.cover-details time');
    assert.match(coverDate, /^\d{4}\. \d{2}\. \d{2}\.$/);
    assert.deepEqual(await texts('.cover-details'), ['60252069 박성호 · ' + coverDate]);
    assert.equal(coverDate, await run(`(() => {
      const date = new Date();
      const pad = value => String(value).padStart(2, '0');
      return date.getFullYear() + '. ' + pad(date.getMonth() + 1) + '. ' + pad(date.getDate()) + '.';
    })()`), '표지 날짜는 브라우저의 오늘 날짜입니다.');
    assert.equal(await run("getComputedStyle(document.querySelector('#slide h1')).fontSize"), '68px');
    assert(await run(`(() => {
      const layout = document.querySelector('#slide .slide-layout').getBoundingClientRect();
      const header = document.querySelector('#slide .slide-header').getBoundingClientRect();
      const line = document.querySelector('.cover-line').getBoundingClientRect();
      const lede = document.querySelector('.cover-line .lede').getBoundingClientRect();
      const details = document.querySelector('.cover-details').getBoundingClientRect();
      return Math.abs((header.top - layout.top) - (layout.bottom - line.bottom)) <= 1 &&
        lede.left === line.left && details.right === line.right && lede.right <= details.left &&
        details.top < lede.bottom && lede.top < details.bottom;
    })()`), '표지 묶음은 세로 가운데에 있고 부제와 발표자 정보는 한 줄입니다.');
    assert.equal(await run("document.querySelector('#slide ol, #slide [aria-label=재생목록]')"), null);
    await key('ArrowRight', 'ArrowRight', 39);
    await expectNumber(2, total);
    assert.deepEqual(await texts('#slide .badge-pill, #slide h2, .intro-topic-labels span'), [
      '주제', '음악 플레이리스트 정렬·리뷰 서비스', '배경', '해결'
    ]);
    assert.deepEqual(await texts('.intro-problem'), [
      'YouTube Music은 플레이리스트 정렬·편집 기능이 부족하다',
      '곡마다 내 감상을 남겨 두기 어렵다',
      '취향이 비슷한 사람의 목록을 찾기 어렵다'
    ]);
    assert.deepEqual(await texts('.intro-solution'), ['기존 목록을 불러와 정리', '리뷰로 감상 기록', '비슷한 취향의 목록 추천']);
    assert.deepEqual(await texts('.intro-arrow'), Array(3).fill('→'));
    assert.deepEqual(await texts('.intro-topic-number'), ['1', '2', '3']);
    await key('ArrowRight', 'ArrowRight', 39);
    await expectNumber(3, total);
    assert.deepEqual(await texts('#slide .badge-pill, #slide h2'), ['고유 기능', '다섯 가지 기능']);
    const featureNames = await texts('ol.agenda > li > strong');
    const descriptions = [
      '링크 하나로 공개 재생목록을 내 목록에 담기, 같은 곡은 재사용',
      '같은 목록에 같은 곡은 한 번만',
      '▲▼로 옮겨 저장, 제목·가수·별점 기준 정렬',
      '한 곡에 한 사람 한 리뷰, 평균 별점과 리뷰 수 표시',
      '별점이 비슷한 사용자의 공개 목록 추천'
    ];
    assert.deepEqual(await texts('ol.agenda > li'), featureNames.map((name, index) => name + ' · ' + descriptions[index]));
    const featureLayout = await run('(' + agendaLayout + ')()');
    const featureText = await slideText();
    await key(' ', 'Space', 32);
    await expectNumber(4, total);
    assert.deepEqual(await texts('#slide .badge-pill, #slide h2, #slide .slide-subtitle'),
      ['데모', '시연 순서', 'A 계정으로 로그인한 상태에서 시작']);
    assert(parts[0].slides.every(slide => slide.steps === 0), '소개에는 단계가 없어야 합니다.');
    const demoNames = await texts('ol.agenda > li > strong');
    assert.deepEqual(demoNames, [
      'YouTube 재생목록 불러오기',
      '곡 담기와 중복 차단',
      '순서 저장·자동 정렬',
      '리뷰와 평균 별점',
      '비슷한 취향의 공개 목록 추천'
    ]);
    assert.deepEqual(await texts('ol.agenda > li'), demoNames);
    assert.deepEqual(featureNames, demoNames, '고유 기능과 데모의 항목 이름과 순서');
    const demoLayout = await run('(' + agendaLayout + ')()');
    assert.deepEqual(demoLayout, featureLayout, '고유 기능과 데모의 각 줄 위치와 높이가 같습니다.');
    assert(demoLayout.fillsBody && demoLayout.rows.every(({ height }) =>
      Math.abs(height - demoLayout.rows[0].height) < 1), '목록의 다섯 줄은 본문 높이를 똑같이 나눕니다.');
    await key('ArrowLeft', 'ArrowLeft', 37);
    await expectNumber(3, total);
    assert.equal(await slideText(), featureText);

    await key('o', 'KeyO', 79);
    assert.deepEqual(await run("[...document.querySelectorAll('#slide-list button')].map(button => button.textContent)"),
      allSlides.map(slide => slide.title));
    assert.equal(await run("document.querySelector('dialog').open"), true);
    await key('Escape', 'Escape', 27);
    await settleAnimations();
    assert.equal(await run("document.querySelector('dialog').open"), false);
    await key('o', 'KeyO', 79);
    await run("document.querySelectorAll('#slide-list button')[3].click()");
    await expectNumber(4, total);
    await key('n', 'KeyN', 78);
    assert.equal(await run("document.querySelector('#notes').hidden"), false);
    assert.equal(await run("document.querySelector('#notes').textContent"), allSlides[3].notes);
    await key('n', 'KeyN', 78);
    await key('t', 'KeyT', 84);
    assert.match(await run("document.querySelector('#timer').textContent"), /^전체 \d+:\d\d · 소개 \d+:\d\d \/ 00:20$/);
    await jump(5);
    assert.match(await run("document.querySelector('#timer').textContent"), /^전체 \d+:\d\d · 질의응답 \d+:\d\d \/ 00:05$/);
    assert.deepEqual(await texts('#slide .slide-layout--cover h1'), ['질의응답']);
    assert.equal(await slideText(), '질의응답');

    // 발표자 창: 같은 이름으로 window.open('')을 부르면 새로 만들지 않고 열린 창을 돌려줍니다.
    await key('p', 'KeyP', 80);
    const presenterText = selector => run(`window.open('', 'deck-presenter').document.querySelector(${JSON.stringify(selector)}).textContent`);
    assert.equal(await presenterText('#title'), '질의응답');
    assert.equal(await presenterText('#position'), `질의응답 · 5 / ${total} · 단계 0 / 0 · 약 5초`);
    assert.deepEqual(await run(`[...window.open('', 'deck-presenter').document.querySelectorAll('#script p')]
      .map(line => [line.textContent, line.hasAttribute('aria-current')])`), [['이상으로 시연을 마치겠습니다. 질문 받겠습니다.', true]]);
    assert.equal(await presenterText('#next'), '다음 장: ' + allSlides[5].title);
    assert.match(await presenterText('#timer'), /^전체 \d+:\d\d · 질의응답 \d+:\d\d \/ 00:05$/);
    assert.deepEqual(await run("[document.querySelector('#notes').hidden, document.querySelector('#timer').hidden]"), [true, true]);
    await key('n', 'KeyN', 78);
    assert.equal(await run("document.querySelector('#notes').hidden"), true, '발표자 창이 열려 있으면 N은 무시합니다.');
    await run("window.open('', 'deck-presenter').document.querySelector('#forward').click()");
    await expectNumber(6, total);
    assert.equal(await presenterText('#title'), allSlides[5].title);
    assert.match(await presenterText('#position'), /^부록: 구조와 기본 기능 · 6 \/ \d+ · 단계 0 \/ \d+$/);
    await run("window.open('', 'deck-presenter').close()");

    await jump(17);
    assert.deepEqual(await texts('#slide .slide-subtitle'), ['재생목록 링크 → POST /api/playlists/import']);
    assert.deepEqual(await texts('.import-flow h3'), ['링크 검증', 'Python 조회', '같은 곡 판단', '200곡 묶음 저장']);
    assert.deepEqual(await texts('.response-grid :is(.status-ok, .status-error)'), ['201', '400', '502', '503']);
    await jump(18);
    assert.deepEqual(await texts('.matching-order tbody tr > :nth-child(2)'), [
      '영상 ID videoId', '제목·가수 키 songKey.ts', '같은 재생목록의 앞 곡', '일치하는 곡 없음'
    ]);
    assert.deepEqual(await texts('.matching-examples code'), ['(Inst.)', '(Cover)']);
    await key('End', 'End', 35);
    await expectNumber(total, total);
    await key('Home', 'Home', 36);
    await expectNumber(1, total);
    await run("document.querySelector('#slide h1').click()");
    await expectNumber(2, total);
    await jump(3);
    await expectNumber(3, total);
    assert.equal(await run('location.hash'), '#slide-3');
    await load('Page.reload');
    await expectNumber(3, total);
    assert.equal(await run('location.hash'), '#slide-3');

    const stageSize = () => run(`(() => {
      const { width, height } = document.querySelector('#stage').getBoundingClientRect();
      return [width, height].map(Math.round);
    })()`);
    await setViewport(1000, 800);
    await settleAnimations();
    assert.deepEqual(await stageSize(), [1000, 563]);
    await setViewport(1280, 720);
    await settleAnimations();
    assert.deepEqual(await stageSize(), [1280, 720]);

    const captureDir = process.env.DECK_CAPTURE_DIR && resolve(process.env.DECK_CAPTURE_DIR, 'deck-final');
    if (captureDir) await mkdir(captureDir, { recursive: true });
    let checkedSteps = 0;
    for (const [position, { title, steps }] of allSlides.entries()) {
      const index = position + 1;
      await jump(index);
      assert.equal(await run("getComputedStyle(document.querySelector('#stage')).backgroundImage"), 'none', title + '의 무대 배경');
      for (let step = 0; step <= steps; step++) {
        if (step > 0) await key('ArrowRight', 'ArrowRight', 39);
        await expectNumber(index, total);
        await settleAnimations();
        assert.deepEqual(await run('(' + slideLayoutProblems + ')()'), [], title + ' ' + step + '단계');
        checkedSteps++;
      }
      if (index <= mainSlides.length) {
        assert.deepEqual(await run('(' + boxedSlideElements + ')()'), [], title + '의 카드, 테두리 및 배경 상자');
      }
      if (index <= parts[0].slides.length) {
        assert(await run(`[...document.querySelectorAll('#slide *')].every(element =>
          !element.matches('style') && ['68px', '42px', '28px', '25px', '20px', '16px', '13px'].includes(getComputedStyle(element).fontSize)
        )`), title + '의 공통 글자 크기');
      }
      if (index === 3 || index === 4) {
        assert(await run(`[...document.querySelectorAll('.agenda > li')].every(row => {
          const style = getComputedStyle(row);
          const color = variable => style.getPropertyValue(variable).trim();
          const rgb = hex => 'rgb(' + hex.slice(1).match(/../g).map(value => parseInt(value, 16)).join(', ') + ')';
          return style.listStyleType === 'decimal' && style.listStylePosition === 'inside' &&
            style.fontSize === '25px' && style.paddingTop === '16px' && style.paddingBottom === '16px' &&
            style.borderBottomColor === rgb(color('--hairline-strong')) &&
            getComputedStyle(row, '::marker').color === rgb(color('--body')) &&
            getComputedStyle(row.querySelector('strong')).color === rgb(color('--ink'));
        })`), title + '의 목차 순번, 글자 크기, 색, 간격과 구분선');
      }
      if (captureDir) {
        const { data } = await page('Page.captureScreenshot', { format: 'png' });
        const filename = 'slide-' + String(index).padStart(2, '0') + '.png';
        await writeFile(resolve(captureDir, filename), Buffer.from(data, 'base64'));
      }
    }

    await load('Page.navigate', { url: url + '?test=appendix' });
    const testTotal = total + 2;
    await jump(testTotal - 1);
    await expectNumber(testTotal - 1, testTotal);
    assert.match(await slideText(), /상태 0$/);
    await key('t', 'KeyT', 84);
    assert.match(await run("document.querySelector('#timer').textContent"), /^전체 \d+:\d\d · 검사용 부록 \d+:\d\d$/);
    await key('ArrowRight', 'ArrowRight', 39);
    assert.match(await slideText(), /상태 1$/);
    await key('ArrowRight', 'ArrowRight', 39);
    assert.match(await slideText(), /상태 2$/);
    await key('ArrowRight', 'ArrowRight', 39);
    await expectNumber(testTotal, testTotal);
    await key('ArrowLeft', 'ArrowLeft', 37);
    await expectNumber(testTotal - 1, testTotal);
    assert.match(await slideText(), /상태 2$/);
    await key('ArrowLeft', 'ArrowLeft', 37);
    assert.match(await slideText(), /상태 1$/);
    await jump(testTotal - 1);
    assert.match(await slideText(), /상태 0$/);

    assert.deepEqual(events.filter(event => event.method === 'Runtime.exceptionThrown' ||
      (event.method === 'Runtime.consoleAPICalled' && event.params.type === 'error')), [], '콘솔 오류');
    const localRoot = new URL('./', url).href;
    const unexpected = events.filter(event => event.method === 'Network.requestWillBeSent' &&
      !event.params.request.url.startsWith(localRoot));
    assert.deepEqual(unexpected, [], '덱 디렉터리 외부 요청');
    if (captureDir) console.log('마지막 단계 캡처 ' + total + '장 · ' + captureDir);
    console.log('Chrome ' + total + '장 · ' + checkedSteps + '개 화면 상태 · 조작, 노트, 레이아웃, 오프라인 검사 통과');
  } finally {
    clearTimeout(timeout);
    chrome.kill();
  }
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
