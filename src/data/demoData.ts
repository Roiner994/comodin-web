export interface DemoCard {
  id: string;
  word: string;
  ipa: string;
  meaningEs: string;
  meaningEn: string;
  sentence: string;
  translationEs: string;
  sourceEs: string;
  sourceEn: string;
  timestamp?: string;
  pronunciationTipEs: string;
  pronunciationTipEn: string;
  pronunciationWeakWord: string;
  dictationSampleTypo: string;
  gameBlank: string;
  gameOptions: string[];
  challengeInput: string;
  challengeScore: string;
  challengeFeedbackEs: string;
  challengeFeedbackEn: string;
  challengeBetter: string;
}

export const DEMO_CARDS: DemoCard[] = [
  {
    id: 'turn-down',
    word: 'turn down',
    ipa: '/tɜːrn daʊn/',
    meaningEs: 'bajar el volumen · rechazar',
    meaningEn: 'lower volume · refuse an offer',
    sentence: 'So I told him to turn down the music, and he gave up.',
    translationEs: 'Así que le dije que bajara la música, y se rindió.',
    sourceEs: 'Ver tu serie · 00:14:22',
    sourceEn: 'Watch your show · 00:14:22',
    timestamp: '00:14:22',
    pronunciationTipEs: 'Marca bien la vocal /ɜː/ en «turn» sin soltar la r al final.',
    pronunciationTipEn: 'Hold the /ɜː/ vowel in “turn” cleanly before linking into “down”.',
    pronunciationWeakWord: 'music',
    dictationSampleTypo: 'So I told him to turn on the music and he gave up',
    gameBlank: 'Could you _____ the volume? I cannot hear the call.',
    gameOptions: ['turn down', 'put off', 'run into'],
    challengeInput: 'I need to turn down the noise because I study.',
    challengeScore: '8 / 10',
    challengeFeedbackEs: 'Usaste bien el phrasal verb. En inglés natural «the volume» o «the music» suena mejor que «the noise».',
    challengeFeedbackEn: 'Great use of the phrasal verb. Native speakers usually pair “turn down” with “the volume” or “the music”.',
    challengeBetter: 'Could you turn down the music? I am trying to study.'
  },
  {
    id: 'hang-on',
    word: 'hang on',
    ipa: '/hæŋ ɒn/',
    meaningEs: 'espera un momento · aguanta',
    meaningEn: 'wait a moment · hold tight',
    sentence: 'Hang on, I forgot my keys on the table!',
    translationEs: '¡Espera un momento, olvidé mis llaves en la mesa!',
    sourceEs: 'Ver tu serie · 00:18:42',
    sourceEn: 'Watch your show · 00:18:42',
    timestamp: '00:18:42',
    pronunciationTipEs: 'Alarga ligeramente la vocal /iː/ en «keys» para que no suene como «kiss».',
    pronunciationTipEn: 'Lengthen the /iː/ vowel in “keys” so it stays distinct from “kiss”.',
    pronunciationWeakWord: 'keys',
    dictationSampleTypo: 'Hang in I forgot my kiss on the table',
    gameBlank: '_____, let me grab my jacket before we leave.',
    gameOptions: ['Hang on', 'Check out', 'Figure out'],
    challengeInput: 'Hang on a second, I find my wallet.',
    challengeScore: '7.5 / 10',
    challengeFeedbackEs: '«Hang on a second» suena súper natural; cambia «I find» por «let me find» para la acción en curso.',
    challengeFeedbackEn: '“Hang on a second” sounds totally natural; use “let me find” for an action happening right now.',
    challengeBetter: 'Hang on a second, let me grab my wallet.'
  },
  {
    id: 'check-out',
    word: 'check out',
    ipa: '/tʃek aʊt/',
    meaningEs: 'echar un vistazo · mirar',
    meaningEn: 'take a look at · inspect',
    sentence: 'Check out this view from the top of the hill!',
    translationEs: '¡Mira esta vista desde lo alto de la colina!',
    sourceEs: 'YouTube · 04:18',
    sourceEn: 'YouTube · 04:18',
    timestamp: '04:18',
    pronunciationTipEs: 'Enlaza «check» con «out» como una sola palabra fluida: /tʃe-kaʊt/.',
    pronunciationTipEn: 'Link “check” smoothly into “out” as one beat: /tʃe-kaʊt/.',
    pronunciationWeakWord: 'view',
    dictationSampleTypo: 'Check out this few from the top of the hill',
    gameBlank: 'You have to _____ that new café around the corner.',
    gameOptions: ['check out', 'gave up', 'turn down'],
    challengeInput: 'Check out this video, it is very good for English.',
    challengeScore: '8.5 / 10',
    challengeFeedbackEs: 'Natural y directa. Puedes darle aún más fuerza cambiando «very good» por «great».',
    challengeFeedbackEn: 'Natural and direct. Swap “very good” for “great” to sound even smoother.',
    challengeBetter: 'Check out this video — it is great for practicing English.'
  },
  {
    id: 'run-into',
    word: 'run into',
    ipa: '/rʌn ˈɪntuː/',
    meaningEs: 'encontrarse por casualidad con',
    meaningEn: 'meet unexpectedly by chance',
    sentence: 'On the night train, Clara ran into an old friend from school.',
    translationEs: 'En el tren nocturno, Clara se encontró por casualidad con un viejo amigo del colegio.',
    sourceEs: 'Libro · The Night Train (B1)',
    sourceEn: 'Book · The Night Train (B1)',
    pronunciationTipEs: 'Mantén corta la vocal /ɪ/ en «into» y acentúa la primera sílaba.',
    pronunciationTipEn: 'Keep the /ɪ/ crisp in “into” with light stress on the first syllable.',
    pronunciationWeakWord: 'friend',
    dictationSampleTypo: 'On the night train Clara run into an old friend',
    gameBlank: 'Guess who I _____ at the market this morning?',
    gameOptions: ['ran into', 'put off', 'to go'],
    challengeInput: 'Yesterday I run into my teacher in the street.',
    challengeScore: '7.5 / 10',
    challengeFeedbackEs: 'Muy buen uso de contexto. Como ocurrió ayer, usa el pasado «ran into».',
    challengeFeedbackEn: 'Great context. Because it happened yesterday, switch to past tense “ran into”.',
    challengeBetter: 'Yesterday I ran into my teacher on the street.'
  },
  {
    id: 'to-go',
    word: 'to go',
    ipa: '/tə ɡoʊ/',
    meaningEs: 'para llevar (comida o bebida)',
    meaningEn: 'packaged to take away',
    sentence: 'One iced coffee to go, please — tap to pay is fine.',
    translationEs: 'Un café helado para llevar, por favor; pago sin contacto está bien.',
    sourceEs: 'Foto · Menú de café',
    sourceEn: 'Photo · Café menu',
    pronunciationTipEs: 'Reduce «to» a una sílaba suave /tə/ y redondea bien el final de «go» (/ɡoʊ/).',
    pronunciationTipEn: 'Reduce “to” to a quick /tə/ and round out the /oʊ/ glide in “go”.',
    pronunciationWeakWord: 'iced',
    dictationSampleTypo: 'One ice coffee to go please tap to pay',
    gameBlank: 'Are you dining in, or is this order _____?',
    gameOptions: ['to go', 'hang on', 'turn down'],
    challengeInput: 'Can I have two sandwiches to go please?',
    challengeScore: '9.5 / 10',
    challengeFeedbackEs: 'Impecable y súper natural en cualquier cafetería de habla inglesa.',
    challengeFeedbackEn: 'Spotless and completely natural in any English-speaking café.',
    challengeBetter: 'Could I get two sandwiches to go, please?'
  },
  {
    id: 'put-off',
    word: 'put off',
    ipa: '/pʊt ɒf/',
    meaningEs: 'aplazar · posponer',
    meaningEn: 'postpone · delay until later',
    sentence: 'We had to put off the trip until the storm cleared.',
    translationEs: 'Tuvimos que aplazar el viaje hasta que pasó la tormenta.',
    sourceEs: 'Extensión · Netflix',
    sourceEn: 'Extension · Netflix',
    pronunciationTipEs: 'Enlaza la /t/ de «put» con «off» con un toque rápido de lengua (/pʊ-ɾɒf/).',
    pronunciationTipEn: 'Link “put” into “off” smoothly with a quick flap /t/ sound.',
    pronunciationWeakWord: 'cleared',
    dictationSampleTypo: 'We had to put of the trip until the storm cleared',
    gameBlank: 'Stop _____ that phone call — just make it now.',
    gameOptions: ['putting off', 'hanging on', 'checking out'],
    challengeInput: 'Do not put off your English practice for tomorrow.',
    challengeScore: '9 / 10',
    challengeFeedbackEs: 'Clarity total. En inglés cotidiano suele usarse «until tomorrow» en vez de «for tomorrow».',
    challengeFeedbackEn: 'Crystal clear. Swap “for tomorrow” to “until tomorrow” for native flow.',
    challengeBetter: 'Don’t put off your English practice until tomorrow.'
  }
];

export interface BookSample {
  id: string;
  title: string;
  author: string;
  level: 'A2' | 'B1' | 'B2';
  chapters: number;
  cover: string;
  cardId: string;
  excerptBefore: string;
  excerptWord: string;
  excerptAfter: string;
  wordMeaningEs: string;
  wordMeaningEn: string;
  wordIpa: string;
}

export const BOOK_SAMPLES: BookSample[] = [
  {
    id: 'the-lost-dog',
    title: 'The Lost Dog',
    author: 'Flashcardia Stories',
    level: 'A2',
    chapters: 4,
    cover: '/art/books/the-lost-dog.jpg',
    cardId: 'hang-on',
    excerptBefore: 'It was a bright Saturday morning. “',
    excerptWord: 'Hang on',
    excerptAfter: ', Max!” Lily called as her little brown dog raced toward the autumn park gate.',
    wordMeaningEs: 'Espera un momento · aguanta',
    wordMeaningEn: 'Wait a moment',
    wordIpa: '/hæŋ ɒn/'
  },
  {
    id: 'the-night-train',
    title: 'The Night Train',
    author: 'Flashcardia Stories',
    level: 'B1',
    chapters: 6,
    cover: '/art/books/the-night-train.jpg',
    cardId: 'run-into',
    excerptBefore: 'Steam curled past the stone bridge. Clara never expected to ',
    excerptWord: 'run into',
    excerptAfter: ' someone who knew her secret on the midnight carriage.',
    wordMeaningEs: 'Encontrarse por casualidad con',
    wordMeaningEn: 'Meet unexpectedly by chance',
    wordIpa: '/rʌn ˈɪntuː/'
  },
  {
    id: 'the-lighthouse-diary',
    title: 'The Lighthouse Diary',
    author: 'Flashcardia Stories',
    level: 'B2',
    chapters: 8,
    cover: '/art/books/the-lighthouse-diary.jpg',
    cardId: 'put-off',
    excerptBefore: 'Dark clouds rolled over the cliff. She could not ',
    excerptWord: 'put off',
    excerptAfter: ' climbing the lantern tower another minute — the ferry was already in sight.',
    wordMeaningEs: 'Aplazar · posponer',
    wordMeaningEn: 'Postpone · delay',
    wordIpa: '/pʊt ɒf/'
  },
  {
    id: 'alice',
    title: "Alice's Adventures in Wonderland",
    author: 'Lewis Carroll',
    level: 'B1',
    chapters: 12,
    cover: '/art/books/alice.jpg',
    cardId: 'check-out',
    excerptBefore: 'Burning with curiosity, Alice hurried across the rose garden to ',
    excerptWord: 'check out',
    excerptAfter: ' why the White Rabbit kept glancing at his pocket watch.',
    wordMeaningEs: 'Echar un vistazo · averiguar',
    wordMeaningEn: 'Take a look · investigate',
    wordIpa: '/tʃek aʊt/'
  }
];
