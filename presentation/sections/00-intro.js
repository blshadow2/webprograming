(() => {
  const serviceName = '음악 플레이리스트 서비스';
  const features = [
    ['YouTube 재생목록 불러오기', '링크 하나로 공개 재생목록을 내 목록에 담기, 같은 곡은 재사용'],
    ['곡 담기와 중복 차단', '같은 목록에 같은 곡은 한 번만'],
    ['순서 저장·자동 정렬', '▲▼로 옮겨 저장, 제목·가수·별점 기준 정렬'],
    ['리뷰와 평균 별점', '한 곡에 한 사람 한 리뷰, 평균 별점과 리뷰 수 표시'],
    ['비슷한 취향의 공개 목록 추천', '별점이 비슷한 사용자의 공개 목록 추천']
  ];

  const playlist = [
    ['LETTER', '별점 없음'],
    ['APARECIUM', '5점'],
    ['On the street (feat. ASH ISLAND)', '4점'],
    ['Think About You', '5점']
  ];
  const topicPairs = [
    ['YouTube Music은 플레이리스트 정렬·편집 기능이 부족하다', '기존 목록을 불러와 정리'],
    ['곡마다 내 감상을 남겨 두기 어렵다', '리뷰로 감상 기록'],
    ['취향이 비슷한 사람의 목록을 찾기 어렵다', '비슷한 취향의 목록 추천']
  ];

  const numberedList = (rows, renderRow, className = '') => `
    <ol class="intro-list ${className}" role="list">
      ${rows.map((row, index) => `
        <li><span class="intro-number" aria-hidden="true">${index + 1}</span>${renderRow(row)}</li>
      `).join('')}
    </ol>`;

  const detailSlide = (title, body) => `
    <div class="slide-layout intro-detail">
      <header class="slide-header"><h2>${title}</h2></header>
      <div class="slide-body">${body}</div>
    </div>`;

  Deck.registerSection({
    id: 'intro',
    order: 0,
    title: '소개',
    minutes: 20 / 60,
    slides: [
      {
        title: serviceName,
        html: `
          <div class="slide-layout intro-cover">
            <header class="intro-cover-heading">
              <h1>${serviceName}</h1>
              <p class="slide-subtitle">고급웹프로그래밍 기말 발표</p>
              <p class="slide-subtitle"><small>60252069 박성호</small></p>
            </header>
            <section class="intro-playlist" aria-label="재생목록">
              <p class="intro-playlist-title">재생목록</p>
              ${numberedList(playlist, ([song, rating]) => `
                <span class="intro-song">${song}</span>
                <small class="intro-rating">${rating}</small>
                <small class="intro-handle" aria-hidden="true">▲▼</small>
              `)}
            </section>
          </div>`,
        notes: '약 2초. 발표를 시작하겠습니다.'
      },
      {
        title: '주제',
        html: detailSlide('주제', `
          <p class="intro-topic-name">음악 플레이리스트 정렬·리뷰 서비스</p>
          <div>
            <div class="intro-topic-labels"><span>배경</span><span>해결</span></div>
            ${numberedList(topicPairs, ([problem, solution]) => `
              <span class="intro-problem">${problem}</span>
              <span><span class="intro-arrow" aria-hidden="true">→</span> <span class="intro-solution">${solution}</span></span>
            `, 'intro-topic-list')}
          </div>`),
        notes: '약 7초. 유튜브 뮤직은 플레이리스트 정렬과 편집 기능이 부족합니다. 그래서 목록을 불러와 정리하고, 리뷰로 기록하고, 비슷한 취향의 목록을 추천받는 서비스를 만들었습니다.'
      },
      {
        title: '고유 기능',
        html: detailSlide('고유 기능', numberedList(features, ([name, description]) => `
          <span class="intro-feature-name">${name}</span>
          <span class="intro-description">${description}</span>
        `, 'intro-feature-list')),
        notes: '약 7초. 고유 기능은 불러오기, 중복 차단, 순서 저장과 정렬, 리뷰와 평균 별점, 취향 추천의 다섯 가지이고, 이 순서로 시연합니다.'
      },
      {
        title: '데모',
        html: detailSlide('데모', `
          <p class="intro-demo-condition">A 계정으로 로그인한 상태에서 시작</p>
          ${numberedList(features, ([name]) => `<span class="intro-feature-name">${name}</span>`)}
        `),
        notes: '약 4초. A로 로그인한 상태에서 시작하겠습니다.\n(브라우저로 전환해 시연을 시작합니다.)'
      }
    ]
  });
})();
