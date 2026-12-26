import { addDeck, id, type Library } from './library'

export const samples = [
  {
    name: 'Vocabulary',
    art: 'ramen',
    cards: [
      ['食べる', '毎朝パンを食べます。', 'To eat', 'たべる · I eat bread every morning.'],
      ['読む', '電車で本を読みます。', 'To read', 'よむ · I read a book on the train.'],
      ['友達', '友達と映画を見ます。', 'Friend', 'ともだち · I watch a movie with a friend.'],
      ['駅', '駅はどこですか。', 'Station', 'えき · Where is the station?'],
      ['電車', '電車で行きます。', 'Train', 'でんしゃ · I go by train.'],
      ['天気', '今日はいい天気です。', 'Weather', 'てんき · The weather is nice today.'],
      ['静か', 'この公園は静かです。', 'Quiet', 'しずか · This park is quiet.'],
      ['歩く', '学校まで歩きます。', 'To walk', 'あるく · I walk to school.'],
      ['美味しい', 'このラーメンは美味しいです。', 'Delicious', 'おいしい · This ramen is delicious.'],
      ['明日', '明日、また会いましょう。', 'Tomorrow', 'あした · Let’s meet again tomorrow.'],
    ],
  },
  {
    name: 'Kanji',
    art: 'gate',
    cards: [
      ['水', '水を飲みます。', 'Water', 'みず · 水曜日 (すいようび) Wednesday'],
      ['山', '山に登ります。', 'Mountain', 'やま · 富士山 (ふじさん) Mount Fuji'],
      ['火', '火を消します。', 'Fire', 'ひ · 火曜日 (かようび) Tuesday'],
      ['木', '大きな木があります。', 'Tree, wood', 'き · 木曜日 (もくようび) Thursday'],
      ['月', '月がきれいです。', 'Moon, month', 'つき · 月曜日 (げつようび) Monday'],
      ['日', '日が昇ります。', 'Sun, day', 'ひ · 日曜日 (にちようび) Sunday'],
      ['川', '川で泳ぎます。', 'River', 'かわ · 川口 (かわぐち) river mouth'],
      ['雨', '雨が降っています。', 'Rain', 'あめ · 大雨 (おおあめ) heavy rain'],
      ['花', '花が咲きます。', 'Flower', 'はな · 花見 (はなみ) flower viewing'],
      ['空', '空が青いです。', 'Sky, empty', 'そら · 空気 (くうき) air'],
    ],
  },
  {
    name: 'Grammar',
    art: 'crane',
    cards: [
      ['〜たい', '日本に行きたいです。', 'Want to do something', 'I want to go to Japan.'],
      ['〜てもいい', 'ここに座ってもいいですか。', 'May do something', 'May I sit here?'],
      [
        '〜ている',
        '今、本を読んでいます。',
        'An action in progress or a resulting state',
        'I am reading a book now.',
      ],
      ['〜ながら', '音楽を聞きながら歩きます。', 'While doing something', 'I walk while listening to music.'],
      ['〜から', '寒いから、窓を閉めます。', 'Because', 'I’ll close the window because it’s cold.'],
      [
        '〜たことがある',
        '京都に行ったことがあります。',
        'Have done something before',
        'I have been to Kyoto.',
      ],
      ['〜なければならない', '早く起きなければなりません。', 'Must do something', 'I have to get up early.'],
      ['〜ましょう', '一緒に食べましょう。', 'Let’s do something', 'Let’s eat together.'],
      ['〜てください', 'もう一度言ってください。', 'Please do something', 'Please say it again.'],
      [
        '〜つもり',
        '来年、日本に行くつもりです。',
        'Intend to do something',
        'I intend to go to Japan next year.',
      ],
    ],
  },
]

export function addSample(lib: Library, sample: (typeof samples)[number]) {
  const deckId = addDeck(lib, sample.name)
  for (const [question, frontNote, answer, backNote] of sample.cards) {
    lib.cards.push({ id: id(), deckId, question, answer, frontNote, backNote, lastStudy: '', count: 0 })
  }
}
