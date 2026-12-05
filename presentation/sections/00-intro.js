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
              <p class="slide-subtitle">곡을 모아 듣고, 비슷한 취향의 공개 목록을 찾아봅니다.</p>
            </div>
          </div>`,
        notes: '약 6초. 곡을 모아 듣고, 비슷한 취향의 공개 목록을 찾는 서비스입니다.'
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
        notes: '약 8초. 유튜브 목록을 불러온 뒤 순서 저장, 중복 차단, 별점 집계, 추천을 보여 드리겠습니다.'
      },
      {
        title: '브라우저에서 데이터베이스까지',
        html: `
          <div class="slide-layout">
            <header class="slide-header">
              <h2>브라우저에서 데이터베이스까지</h2>
              <p class="slide-subtitle">Express가 요청을 받고, 불러올 때는 Python으로 YouTube 목록을 읽습니다.</p>
            </header>
            <div class="slide-body">
              <div class="request-flow" aria-label="브라우저 · fetch → Express · 컨트롤러·서비스. Express에서 Prisma · PostgreSQL과 Python · YouTube 목록 조회로 분기"></div>
            </div>
          </div>`,
        render(el) {
          Anim.diagram(el.querySelector('.request-flow'), {
            viewBox: '0 0 1136 396',
            nodes: [
              { id: 'browser', x: 438, y: 12, w: 260, h: 80, label: '브라우저 · fetch' },
              { id: 'express', x: 388, y: 145, w: 360, h: 80, label: 'Express · 컨트롤러·서비스' },
              { id: 'database', x: 112, y: 304, w: 328, h: 80, label: 'Prisma · PostgreSQL' },
              { id: 'python', x: 696, y: 304, w: 328, h: 80, label: 'Python · YouTube 목록 조회' }
            ],
            edges: [
              { from: 'browser', to: 'express' },
              { from: 'express', to: 'database' },
              { from: 'express', to: 'python' }
            ]
          });
        },
        notes: '약 6초. Express가 요청을 받고, 불러올 때는 Python으로 유튜브 목록을 읽습니다.'
      }
    ]
  });
})();
