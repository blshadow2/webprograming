(() => {
  const serviceName = '음악 플레이리스트 서비스';
  const features = [
    ['곡 담기와 중복 차단', '같은 목록에 같은 곡은 한 번만'],
    ['순서 저장·자동 정렬', '▲▼로 옮겨 저장, 제목·가수·별점 기준 정렬'],
    ['리뷰와 평균 별점', '한 곡에 한 사람 한 리뷰, 평균 별점과 리뷰 수 표시'],
    ['비슷한 취향의 공개 목록 추천', '별점이 비슷한 사용자의 공개 목록 추천']
  ];
  const demoItems = [['곡 등록과 플레이리스트 생성'], ...features];

  const topicPairs = [
    ['YouTube Music은 플레이리스트 정렬·편집 기능이 부족하다', '순서 편집과 자동 정렬로 정리'],
    ['곡마다 내 감상을 남겨 두기 어렵다', '리뷰로 감상 기록'],
    ['취향이 비슷한 사람의 목록을 찾기 어렵다', '비슷한 취향의 목록 추천']
  ];

  const agendaSlide = (badge, heading, items, { showDescriptions = false, subtitle = '' } = {}) => `
    <div class="slide-layout agenda-layout">
      <header class="slide-header">
        <span class="badge-pill">${badge}</span>
        <h2>${heading}</h2>
        ${subtitle ? `<p class="slide-subtitle">${subtitle}</p>` : ''}
      </header>
      <div class="slide-body">
        <ol class="agenda" style="grid-template-rows: repeat(${items.length}, 1fr)">
          ${items.map(([name, description]) => `
            <li><strong>${name}</strong>${showDescriptions ? ` · ${description}` : ''}</li>
          `).join('')}
        </ol>
      </div>
    </div>`;

  Deck.registerSection({
    id: 'intro',
    order: 0,
    title: '소개',
    minutes: 20 / 60,
    slides: [
      {
        title: serviceName,
        render(el) {
          const date = new Date().toLocaleDateString('ko-KR', {
            year: 'numeric', month: '2-digit', day: '2-digit'
          });
          el.innerHTML = `
            <div class="slide-layout slide-layout--cover">
              <header class="slide-header">
                <span class="badge-pill">고급웹프로그래밍</span>
                <h1>${serviceName}</h1>
              </header>
              <div class="cover-line">
                <p class="lede">플레이리스트 정렬 · 리뷰 · 취향 추천</p>
                <p class="cover-details">60252069 박성호 · <time>${date}</time></p>
              </div>
            </div>`;
        },
        notes: '약 2초. 발표를 시작하겠습니다.'
      },
      {
        title: '주제',
        html: `
          <div class="slide-layout intro-topic">
            <header class="slide-header">
              <span class="badge-pill">주제</span>
              <h2>음악 플레이리스트 정렬·리뷰 서비스</h2>
            </header>
            <div class="slide-body">
              <div>
                <div class="intro-topic-labels"><span>배경</span><span>해결</span></div>
                <ol class="intro-topic-list" role="list">
                  ${topicPairs.map(([problem, solution], index) => `
                    <li>
                      <span class="intro-topic-number" aria-hidden="true">${index + 1}</span>
                      <span class="intro-problem">${problem}</span>
                      <span><span class="intro-arrow" aria-hidden="true">→</span> <span class="intro-solution">${solution}</span></span>
                    </li>
                  `).join('')}
                </ol>
              </div>
            </div>
          </div>`,
        notes: '약 7초. 유튜브 뮤직은 플레이리스트 정렬과 편집 기능이 부족합니다. 그래서 목록의 순서를 편집하고 자동으로 정렬하고, 리뷰로 기록하고, 비슷한 취향의 목록을 추천받는 서비스를 만들었습니다.'
      },
      {
        title: '고유 기능',
        html: agendaSlide('고유 기능', '네 가지 기능', features, { showDescriptions: true }),
        notes: '약 7초. 고유 기능은 중복 차단, 순서 저장과 정렬, 리뷰와 평균 별점, 취향 추천의 네 가지이고, 등록에 이어 이 순서로 시연합니다.'
      },
      {
        title: '데모',
        html: agendaSlide('데모', '시연 순서', demoItems, { subtitle: 'A 계정으로 로그인한 상태에서 시작' }),
        notes: '약 4초. A로 로그인한 상태에서 시작하겠습니다.\n(브라우저로 전환해 시연을 시작합니다.)'
      }
    ]
  });
})();
