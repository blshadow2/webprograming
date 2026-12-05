(() => {
  const styles = `
    <style>
      .recent .slide-body { align-content: center; grid-auto-rows: auto; }
      .recent .feature-card { padding: var(--space-md); border-radius: var(--rounded-lg); }
      .recent p { word-break: keep-all; }
      .recent .reference { color: var(--body); font-size: 16px; }
      .recent .import-flow {
        display: grid;
        grid-template-columns: repeat(4, minmax(0, 1fr));
        gap: var(--space-xl);
        list-style: none;
        margin: 0;
        padding: 0;
      }
      .recent .import-flow li { position: relative; }
      .recent .import-flow li + li::before {
        content: '';
        position: absolute;
        inset: 50% auto auto -22px;
        width: 10px;
        height: 10px;
        border-top: 2px solid var(--accent);
        border-right: 2px solid var(--accent);
        transform: translateY(-50%) rotate(45deg);
      }
      .recent h3 + p { margin-top: var(--space-xs); }
      .recent .import-flow .reference { display: block; margin-top: var(--space-sm); }
      .recent .response-grid { display: grid; grid-template-columns: 2fr 3fr; gap: var(--space-base); }
      .recent .status-ok { color: var(--semantic-success); }
      .recent .status-error { color: var(--semantic-error); }
      .recent .response-grid ul {
        display: grid;
        gap: var(--space-xxs);
        list-style: none;
        margin: var(--space-xs) 0 0;
        padding: 0;
      }
      .recent .matching-order {
        width: 100%;
        border-spacing: 0;
        border: 1px solid var(--line);
        border-radius: var(--rounded-lg);
        overflow: hidden;
        background: var(--surface-card);
        text-align: left;
      }
      .recent .matching-order :is(th, td) {
        padding: var(--space-sm) var(--space-md);
        border-bottom: 1px solid var(--line);
      }
      .recent .matching-order thead { background: var(--surface-card-elevated); }
      .recent .matching-order tbody th { width: 132px; color: var(--accent); }
      .recent .matching-order tr > :nth-child(2) { width: 320px; }
      .recent .matching-order tbody tr:last-child > * { border-bottom: 0; }
      .recent .matching-examples {
        padding: var(--space-sm) var(--space-md);
        border-inline-start: 3px solid var(--accent);
        background: var(--surface-card);
      }
    </style>`;

  function layout(title, subtitle, body) {
    return `${styles}
      <div class="slide-layout recent">
        <header class="slide-header">
          <h2>${title}</h2>
          <p class="slide-subtitle">${subtitle}</p>
        </header>
        <div class="slide-body">${body}</div>
      </div>`;
  }

  Deck.registerSection({
    id: 'recent',
    order: 40,
    title: '부록: 최근 기능',
    minutes: 0,
    slides: [
      {
        title: 'YouTube 재생목록 불러오기',
        html: layout('YouTube 재생목록 불러오기', '재생목록 링크 → <code>POST /api/playlists/import</code>', `
          <ol class="import-flow" role="list">
            <li class="feature-card">
              <h3>링크 검증</h3>
              <p>로그인 확인 후 <code>PL</code>로 시작하는 목록 ID 추출</p>
              <code class="reference">playlistImportRules</code>
              <code class="reference">importPlaylist</code>
            </li>
            <li class="feature-card">
              <h3>Python 조회</h3>
              <p>실행 제한 20초<br>원본에서 최대 500개 처리</p>
              <code class="reference">ytmusic_playlist.py</code>
            </li>
            <li class="feature-card">
              <h3>같은 곡 판단</h3>
              <p>영상 ID와 제목·가수 키로 재사용할 곡 선택</p>
              <code class="reference">importYouTubePlaylist</code>
            </li>
            <li class="feature-card">
              <h3>200곡 묶음 저장</h3>
              <p>곡 등록과 수록을 각각 최대 200곡씩 처리</p>
              <small class="reference">한 트랜잭션으로<br>비공개 목록 생성</small>
            </li>
          </ol>
          <div class="response-grid">
            <article class="feature-card">
              <h3><span class="status-ok">201</span> 성공 응답</h3>
              <ul>
                <li><code>playlist</code> · 새 비공개 목록</li>
                <li><code>importedCount</code> · 불러온 수</li>
                <li><code>skippedCount</code> · 건너뛴 수</li>
                <li><code>truncated</code> · 501번째 항목 존재 여부</li>
              </ul>
            </article>
            <article class="feature-card">
              <h3>주요 실패 응답</h3>
              <ul>
                <li><strong class="status-error">400</strong> · 잘못된 링크</li>
                <li><strong class="status-error">502</strong> · 외부 조회 실패 또는 시간 초과</li>
                <li><strong class="status-error">503</strong> · Python 또는 패키지 미설치</li>
              </ul>
            </article>
          </div>`),
        notes: '질의응답용. 검증을 통과하면 importPlaylist가 ytmusic.service.ts의 importYouTubePlaylist를 호출합니다. 기존 곡까지 포함한 실제 수록 수를 API가 반환하고, 화면은 바로 새 목록 상세로 이동합니다. 미로그인은 401, 접근 가능한 목록이나 담을 곡이 없으면 404, 이미 두 건을 처리 중이면 429입니다. 저장 도중 실패하면 트랜잭션 전체가 롤백됩니다.'
      },
      {
        title: '같은 곡 판단 순서',
        html: layout('같은 곡 판단 순서', '<code>importYouTubePlaylist</code>에서 먼저 일치하는 곡을 선택합니다.', `
          <table class="matching-order" aria-label="같은 곡 판단 순서">
            <thead><tr><th scope="col">우선순위</th><th scope="col">비교 대상</th><th scope="col">선택 결과</th></tr></thead>
            <tbody>
              <tr>
                <th scope="row">1</th><td>영상 ID <code>videoId</code></td><td>같은 영상 ID의 기존 곡 재사용</td>
              </tr>
              <tr>
                <th scope="row">2</th><td>제목·가수 키 <code>songKey.ts</code></td><td>같은 키의 기존 곡 재사용 (여럿이면 가장 작은 곡 ID)</td>
              </tr>
              <tr>
                <th scope="row">3</th><td>같은 재생목록의 앞 곡</td><td>이번 목록에서 앞서 선택한 같은 키의 새 곡 재사용</td>
              </tr>
              <tr>
                <th scope="row">4</th><td>일치하는 곡 없음</td><td>새 곡으로 등록</td>
              </tr>
            </tbody>
          </table>
          <div class="matching-examples">
            <p>영상 ID가 다르면, 제목의 <code>(Inst.)</code>나 <code>(Cover)</code> 표기가 키에 남아 원곡과 별개로 처리됩니다.</p>
          </div>`),
        notes: '질의응답용. src/utils/songKey.ts의 songKey는 제목과 가수에 NFKC와 소문자 변환을 적용한 뒤 문자·결합 표시·숫자를 남깁니다. 제목의 괄호 속 피처링 표기는 제거합니다. 기존 곡을 재사용할 때 영상 ID·제목·가수는 유지되고, 같은 곡으로 결정된 두 번째 항목부터는 건너뜁니다.'
      }
    ]
  });
})();
