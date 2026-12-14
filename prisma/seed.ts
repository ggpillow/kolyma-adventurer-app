import 'dotenv/config'
import { PrismaClient } from '../app/generated/prisma/client'
import { createPrismaAdapter } from '../lib/db/adapter'

const ADVENTURE_SLUG = 'demo'

const adapter = createPrismaAdapter(process.env.DATABASE_URL!)
const prisma = new PrismaClient({ adapter })

type Adventure = Awaited<ReturnType<typeof prisma.adventure.create>>

// Чистит справочники, не привязанные к приключению.
// Character не трогаем: на него ссылается CharacterState из партий,
// поэтому персонажей обновим ниже через upsert по имени.
async function resetReferenceTables(): Promise<void> {
  await prisma.recipeIngredient.deleteMany({})
  await prisma.recipe.deleteMany({})
  await prisma.item.deleteMany({})
  await prisma.resource.deleteMany({})
  await prisma.treasure.deleteMany({})
}

// Удаляет приключение и всё поддерево (эпиграф, параграфы, выборы,
// врагов, древние карты, события, финалы) — каскад на уровне схемы.
async function resetAdventure(): Promise<void> {
  await prisma.adventure.deleteMany({ where: { slug: ADVENTURE_SLUG } })
}

// Создаёт приключение и его эпиграф. Возвращает приключение для
// использования в дочерних сущностях.
async function seedAdventure(): Promise<Adventure> {
  const adventure = await prisma.adventure.create({
    data: {
      slug: ADVENTURE_SLUG,
      title: 'Демо-приключение',
      description: 'Черновая история для проверки механик',
      difficulty: 1,
      minPlayers: 2,
      maxPlayers: 5,
      campsiteCount: 3,
      schemeNotes: 'Зелёные тайлы по краю, старт в левом нижнем углу',
    },
  })

  await prisma.epigraph.create({
    data: {
      adventureId: adventure.id,
      author: 'Джек Лондон',
      order: 0,
      text:
        'Жизнь достигает своих вершин в те минуты, когда все её силы ' +
        'устремляются на осуществление поставленных перед ней целей.',
    },
  })

  return adventure
}

// Параграфы истории и выборы между ними.
async function seedStory(adventureId: string): Promise<void> {
  const p1 = await prisma.paragraph.create({
    data: {
      adventureId,
      number: 1,
      storySymbol: 'A',
      title: 'Берег',
      text:
        'Группа высаживается на берегу. Ветер пробирает до костей, ' +
        'но до темноты нужно найти место для ночлега.',
    },
  })

  await prisma.choice.createMany({
    data: [
      { paragraphId: p1.id, label: 'Развести костёр', nextNumber: 2, order: 0 },
      { paragraphId: p1.id, label: 'Идти дальше без привала', nextNumber: 3, order: 1 },
    ],
  })

  const p2 = await prisma.paragraph.create({
    data: {
      adventureId,
      number: 2,
      storySymbol: 'A',
      title: 'Костёр',
      text: 'Огонь разгорается. Все восстанавливают по 1 единице энергии.',
    },
  })

  await prisma.choice.createMany({
    data: [
      { paragraphId: p2.id, label: 'Переждать ночь', nextNumber: 4, order: 0 },
      { paragraphId: p2.id, label: 'Выйти затемно', nextNumber: 3, order: 1 },
    ],
  })

  await prisma.paragraph.createMany({
    data: [
      {
        adventureId,
        number: 3,
        storySymbol: 'A',
        title: 'Холод',
        text: 'Без привала холод добирается до каждого. Каждый теряет 1 здоровье.',
      },
      {
        adventureId,
        number: 4,
        storySymbol: 'B',
        title: 'Тропа',
        text: 'На рассвете тропа уводит к старой избушке. На двери — следы когтей.',
      },
    ],
  })
}

// Ресурсы, предметы и рецепты для крафта.
async function seedCrafting(): Promise<void> {
  const rope = await prisma.resource.create({ data: { name: 'Верёвка' } })
  const cloth = await prisma.resource.create({ data: { name: 'Тряпка' } })
  const nail = await prisma.resource.create({ data: { name: 'Гвоздь' } })
  await prisma.resource.create({
    data: {
      name: 'Мусор',
      isJoker: true,
      description: 'Заменяет один недостающий ресурс при крафте',
    },
  })
  await prisma.resource.create({ data: { name: 'Вода' } })

  const harness = await prisma.item.create({
    data: { name: 'Обвязка', durability: 3, description: 'Помогает при спуске' },
  })
  const backpack = await prisma.item.create({
    data: {
      name: 'Рюкзак',
      durability: 0,
      isBackpack: true,
      freeToUse: true,
      description: 'Позволяет носить на 3 карты больше',
    },
  })

  await prisma.recipe.createMany({
    data: [
      { resultItemId: harness.id, energyCost: 1 },
      { resultItemId: backpack.id, energyCost: 1 },
    ],
  })

  const harnessRecipe = await prisma.recipe.findFirst({
    where: { resultItemId: harness.id },
  })
  if (harnessRecipe) {
    await prisma.recipeIngredient.createMany({
      data: [
        { recipeId: harnessRecipe.id, resourceId: rope.id, quantity: 1 },
        { recipeId: harnessRecipe.id, resourceId: cloth.id, quantity: 1 },
      ],
    })
  }

  const backpackRecipe = await prisma.recipe.findFirst({
    where: { resultItemId: backpack.id },
  })
  if (backpackRecipe) {
    await prisma.recipeIngredient.createMany({
      data: [
        { recipeId: backpackRecipe.id, resourceId: cloth.id, quantity: 2 },
        { recipeId: backpackRecipe.id, resourceId: nail.id, quantity: 1 },
      ],
    })
  }
}

// Сокровища.
async function seedTreasures(): Promise<void> {
  await prisma.treasure.create({
    data: {
      name: 'Оберег',
      singleUse: true,
      description: 'Возвращает выбывшего в игру с полным здоровьем',
    },
  })
  await prisma.treasure.create({
    data: {
      name: 'Компас',
      singleUse: false,
      description: 'Подсказывает направление к выходу',
    },
  })
}

// Персонажи. Через upsert, потому что на Character ссылается CharacterState.
// Если персонаж уже есть — не трогаем; если нет — создаём.
async function seedCharacters(): Promise<void> {
  const heroes = [
    {
      name: 'Рогов',
      role: 'Проводник',
      bio: 'Бывалый охотник, знает тропы',
      maxHealth: 10,
      maxEnergy: 8,
      carryingCapacity: 5,
      skills: 'Знает тропы: не теряется в лесу',
    },
    {
      name: 'Айна',
      role: 'Охотница',
      maxHealth: 9,
      maxEnergy: 10,
      carryingCapacity: 4,
      skills: 'Меткий выстрел: +1 к атаке',
    },
    {
      name: 'Соколов',
      role: 'Геолог',
      maxHealth: 8,
      maxEnergy: 9,
      carryingCapacity: 6,
      skills: 'Находит ресурсы чаще',
    },
  ]

  for (const hero of heroes) {
    await prisma.character.upsert({
      where: { name: hero.name },
      update: {},
      create: hero,
    })
  }
}

// Враги, древняя карта, событие и финалы приключения.
async function seedEncounters(adventureId: string): Promise<void> {
  await prisma.enemy.create({
    data: {
      adventureId,
      name: 'Голодный волк',
      type: 'WEAK',
      healthPerPlayer: 2,
      reward: 'Карта ценности',
      description: 'Одиночный хищник, нападает из-за деревьев',
    },
  })
  await prisma.enemy.create({
    data: {
      adventureId,
      name: 'Хозяин тайги',
      type: 'DANGEROUS',
      healthPerPlayer: 4,
      reward: 'Две карты ценностей',
      description: 'Крупный зверь, не боится человека',
    },
  })
  await prisma.enemy.create({
    data: {
      adventureId,
      name: 'НЕЧТО',
      type: 'DANGEROUS',
      healthPerPlayer: 1,
      isNameless: true,
      description: 'Здоровье равно самому слабому в группе, умноженному на игроков',
    },
  })

  await prisma.ancientCard.create({
    data: {
      adventureId,
      name: 'Древний холода',
      health: 20,
      description: 'Финальный противник демо-приключения',
    },
  })

  await prisma.eventCard.create({
    data: {
      adventureId,
      title: 'Буря',
      text: 'Все теряют по 1 энергии',
      targetAll: true,
    },
  })

  await prisma.ending.createMany({
    data: [
      {
        adventureId,
        number: 1,
        title: 'Никто не выжил',
        text: 'Холод забрал всех.',
        isVictory: false,
      },
      {
        adventureId,
        number: 2,
        title: 'Выход найден',
        text: 'Группа добирается до безопасной зоны.',
        isVictory: true,
      },
    ],
  })
}

// Оркестратор. Только порядок шагов, никаких деталей.
async function main(): Promise<void> {
  await resetReferenceTables()
  await resetAdventure()

  const adventure = await seedAdventure()

  await seedStory(adventure.id)
  await seedCrafting()
  await seedTreasures()
  await seedCharacters()
  await seedEncounters(adventure.id)

  console.log('Сид завершён')
  console.log('Приключение:', adventure.slug)
}

main()
  .catch((error) => {
    console.error(error)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
