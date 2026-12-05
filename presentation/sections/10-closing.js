(() => {
  Deck.registerSection({
    id: 'closing',
    order: 10,
    title: '질의응답',
    minutes: 5 / 60,
    slides: [
      {
        title: '질의응답',
        html: `
          <div class="slide-layout slide-layout--cover">
            <header class="slide-header"><h1>질의응답</h1></header>
          </div>`,
        notes: '약 5초. 이상으로 시연을 마치겠습니다. 질문 받겠습니다.'
      }
    ]
  });
})();
