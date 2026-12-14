export type AdventureStatus = 'ready' | 'wip'

export type EndingBranch = {
  key: string
  label: string
  hint: string
  paragraph: number
}

export type Adventure = {
  slug: string
  symbol: string
  title: string
  tagline: string
  /** Число, потому что CreateWizard ждёт number */
  difficulty: number
  difficultyLabel: string
  status: AdventureStatus
  campsiteCount: number
  minPlayers: number
  maxPlayers: number
  intro: string[]
  endings: EndingBranch[]
  camps: string[]
  bossKey: string | null
}

export const ADVENTURES: Adventure[] = [
  {
    slug: 'rain',
    symbol: 'тучка',
    title: 'Дождь',
    tagline: 'Колымская тайга, размытые тропы',
    difficulty: 2,
    difficultyLabel: 'Средняя',
    status: 'ready',
    campsiteCount: 3,
    minPlayers: 2,
    maxPlayers: 5,
    intro: [
      'Вы просыпаетесь от ощущения чего-то мокрого и холодного на лице. Не просто неприятного — его сводит мучительной судорогой, и вы изо всех сил пытаетесь вывернуться, толком ещё не проснувшись.',
      'Это крыша палатки опять просела под напором дождя, и вам остаётся лишь выползти в промозглую ночь и скользкими, дрожащими руками попытаться починить хлипкую конструкцию. Попутно кляня себя на чём свет стоит, что ни вы, ни ваши спутники не взяли с собой тент.',
      'Каждый из вас надеется, что ливень вот-вот утихнет, хотя и это вряд ли поможет отыскать путь домой: тропы размыло. Попав под шквал, вы окончательно заблудились.',
    ],
    endings: [
      {
        key: 'all',
        label: 'Вся группа добралась до конца',
        hint: 'лесник, тёплые нары',
        paragraph: 1,
      },
      { key: 'lost', label: 'Кто-то пал в дороге', hint: 'лагерь сплавщиков', paragraph: 10 },
      {
        key: 'alone',
        label: 'Выжил только один',
        hint: 'сухая трава, осеннее солнце',
        paragraph: 133,
      },
      { key: 'voices', label: 'Пошли на зов голосов', hint: 'мшистое болото', paragraph: 29 },
    ],
    camps: [
      'Привал поднимается, если в группе есть хотя бы две карты сырого мяса или одна карта консервов. Лидер сбрасывает эти карты.',
      'Разбив лагерь, вы замечаете, что еды почти не осталось. Чтобы перейти к следующему привалу, группа должна поднять хотя бы два жетона исследования.',
    ],
    bossKey: 'ninvit',
  },
  {
    slug: 'pass',
    symbol: 'горы',
    title: 'Перевал',
    tagline: 'Заброшенная дорога к Урчану',
    difficulty: 2,
    difficultyLabel: 'Средняя',
    status: 'ready',
    campsiteCount: 3,
    minPlayers: 2,
    maxPlayers: 5,
    intro: [
      'Друзья всегда говорили вам, что ехать неподготовленным по трассе — худшая из идей. Однако вы никогда никого не слушали и спокойно проходили на своём старом «Уазике» через заброшенные дороги и негостеприимный тундряк.',
      'Машина заглохла к концу поездки, у развалин Урчана — Севвостлаговского трудового лагеря, где когда-то добывали олово. Аккурат посередине дороги вы намертво застряли в колее, по которой когда-то без труда проезжали ГАЗы.',
      'Вам предстоит долгий и нелёгкий путь к трассе, где вы надеетесь встретить людей и на попутках добраться до ближайшего посёлка — Усть-Омчуга.',
    ],
    endings: [
      { key: 'all', label: 'Вся группа добралась до конца', hint: '«Вам помочь?»', paragraph: 20 },
      { key: 'lost', label: 'Кто-то пал в дороге', hint: 'жить и за них', paragraph: 44 },
      { key: 'alone', label: 'Выжил только один', hint: 'лес стал домом', paragraph: 27 },
      {
        key: 'music',
        label: 'Отдались потусторонней музыке',
        hint: 'прозрачная крутящаяся даль',
        paragraph: 151,
      },
    ],
    camps: [
      'Задачи привалов в присланном тексте не сохранились — дописать из книги историй.',
      'Собрав все три цели и дойдя до края карты, лидер тянет карту босса.',
    ],
    bossKey: 'deer',
  },
  {
    slug: 'squeeze',
    symbol: 'снежинка',
    title: 'Прижим',
    tagline: 'Лёд, обморожение, кромка берега',
    difficulty: 3,
    difficultyLabel: 'Высокая',
    status: 'wip',
    campsiteCount: 3,
    minPlayers: 2,
    maxPlayers: 5,
    intro: [
      'Шорк-шорк-шорк-шорк… Ваши подошвы скользят по вспученному льду. Звук печальный: это значит, что сил поднимать ноги у вас уже не осталось.',
      'Все вы находитесь в одинаково бессознательном состоянии и не помните, откуда и зачем идёте. Но каждый из вас знает: впереди, за кромкой горизонта, — дом. И, возможно, спасение, если от обморожения ещё не началась гангрена.',
    ],
    endings: [
      {
        key: 'all',
        label: 'Вся группа добралась до конца',
        hint: 'городская бухта',
        paragraph: 55,
      },
      { key: 'lost', label: 'Кто-то пал в дороге', hint: 'тёплые перчатки', paragraph: 80 },
      { key: 'alone', label: 'Выжил только один', hint: 'вам нельзя к людям', paragraph: 15 },
      {
        key: 'cut',
        label: 'Избавились от лишнего рта',
        hint: 'красное, повсюду красное',
        paragraph: 85,
      },
    ],
    camps: [],
    bossKey: 'tuunbak',
  },
  {
    slug: 'island',
    symbol: 'остров',
    title: 'Остров',
    tagline: 'в разработке',
    difficulty: 3,
    difficultyLabel: '—',
    status: 'wip',
    campsiteCount: 3,
    minPlayers: 2,
    maxPlayers: 5,
    intro: [],
    endings: [],
    camps: [],
    bossKey: 'yuyor',
  },
  {
    slug: 'bear',
    symbol: 'медведь',
    title: 'Медведь',
    tagline: 'в разработке',
    difficulty: 3,
    difficultyLabel: '—',
    status: 'wip',
    campsiteCount: 3,
    minPlayers: 2,
    maxPlayers: 5,
    intro: [],
    endings: [],
    camps: [],
    bossKey: 'yag-mort',
  },
  {
    slug: 'winter',
    symbol: 'зима',
    title: 'Зимняя история',
    tagline: 'в разработке',
    difficulty: 3,
    difficultyLabel: '—',
    status: 'wip',
    campsiteCount: 3,
    minPlayers: 2,
    maxPlayers: 5,
    intro: [],
    endings: [],
    camps: [],
    bossKey: 'khaek',
  },
]

export function adventureFor(slug: string | null | undefined) {
  if (!slug) return null
  return ADVENTURES.find((item) => item.slug === slug) ?? null
}
