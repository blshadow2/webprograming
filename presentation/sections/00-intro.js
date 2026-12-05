(() => {
  const serviceName = '음악 플레이리스트 서비스';

  Deck.registerSection({
    id: 'intro',
    order: 0,
    title: '소개',
    minutes: 20 / 60,
    slides: [
      {
        title: serviceName,
        html: `
          <div class="slide-layout slide-layout--cover">
            <header class="slide-header"><h1>${serviceName}</h1></header>
            <div class="slide-body">
              <p class="slide-subtitle">[이름] · [학번]</p>
            </div>
          </div>`,
        notes: '약 3초. 음악 플레이리스트 서비스 발표를 시작하겠습니다.'
      },
      {
        title: '주제',
        html: `
          <div class="slide-layout">
            <header class="slide-header"><h2>주제</h2></header>
            <div class="slide-body">
              <p class="slide-subtitle">곡을 모아 듣고, 비슷한 취향의 공개 목록을 찾아봅니다.</p>
            </div>
          </div>`,
        notes: '약 5초. 곡을 모아 듣고, 비슷한 취향의 공개 목록을 찾는 서비스입니다.'
      },
      {
        title: '고유 기능',
        html: `
          <div class="slide-layout">
            <header class="slide-header"><h2>고유 기능</h2></header>
            <ol class="slide-body slide-body--grid feature-list" role="list">
              <li class="feature-card">
                <p>수록 순서 저장·자동 정렬</p>
              </li>
              <li class="feature-card">
                <p>같은 곡 중복 담기 차단</p>
              </li>
              <li class="feature-card">
                <p>곡별 1인 1리뷰·평균 별점</p>
              </li>
              <li class="feature-card">
                <p>비슷한 취향의 공개 목록 추천</p>
              </li>
              <li class="feature-card" style="grid-column: 1 / -1">
                <p>YouTube 재생목록 불러오기</p>
              </li>
            </ol>
          </div>`,
        notes: '약 6초. 순서 저장과 자동 정렬, 중복 담기 차단, 1인 1리뷰와 평균 별점, 취향 기반 추천, 유튜브 재생목록 불러오기가 고유 기능입니다.'
      },
      {
        title: '데모',
        html: `
          <style>
            .slide-body.demo-list {
              align-content: start;
              grid-auto-rows: auto;
              gap: var(--space-base);
              margin: 0;
              padding-inline-start: var(--space-xxl);
              font-size: 32px;
              line-height: 1.4;
            }
          </style>
          <div class="slide-layout">
            <header class="slide-header"><h1>데모</h1></header>
            <ol class="slide-body demo-list">
              <li>YouTube 재생목록 불러오기</li>
              <li>곡 담기와 중복 차단</li>
              <li>순서 저장·자동 정렬</li>
              <li>리뷰와 평균 별점</li>
              <li>비슷한 취향의 공개 목록 추천</li>
            </ol>
          </div>`,
        notes: '약 6초. A로 로그인한 상태에서 불러오기, 곡 담기, 순서 저장, 리뷰, 추천 순서로 시연하겠습니다.\n(브라우저로 전환해 시연을 시작합니다.)'
      }
    ]
  });
})();
