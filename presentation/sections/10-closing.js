(() => {
  Deck.registerSection({
    id: 'closing',
    order: 10,
    title: '마무리',
    minutes: 10 / 60,
    slides: [
      {
        title: '시연 정리',
        html: `
          <div class="slide-layout">
            <header class="slide-header"><h2>시연 정리</h2></header>
            <div class="slide-body closing-statements">
              <div class="feature-card"><p>불러온 목록은 <strong>내 비공개 목록</strong>에 저장됩니다.</p></div>
              <div class="feature-card"><p>추천받은 공개 목록은 <strong>화면 순서대로</strong> 이어서 재생됩니다.</p></div>
            </div>
          </div>`,
        notes: '약 10초. 불러온 목록은 비공개로 저장됩니다. 공개 추천 목록은 한 곡이 끝나면 다음 곡을 이어 재생합니다.'
      }
    ]
  });
})();
