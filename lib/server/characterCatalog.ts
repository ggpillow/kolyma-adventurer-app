import type { Prisma } from '../../app/generated/prisma/client'
import { HEROES, type Hero } from '../content/characters'

type CharacterCatalogClient = Pick<Prisma.TransactionClient, 'character'>

export function buildCharacterData(hero: Hero) {
  return {
    id: hero.id,
    name: hero.name,
    bio: hero.bio,
    maxHealth: hero.health,
    maxEnergy: hero.energy,
    skills: `${hero.skill.name}: ${hero.skill.text}`,
  }
}

/**
 * обавляет отсутствующих героев из игрового справочника.
 * Существующие записи сохраняют свои идентификаторы.
 */
export async function ensureCharacterCatalog(db: CharacterCatalogClient): Promise<void> {
  await db.character.createMany({
    data: HEROES.map(buildCharacterData),
    skipDuplicates: true,
  })

  const characters = await db.character.findMany({
    where: {
      OR: [
        { id: { in: HEROES.map((hero) => hero.id) } },
        { name: { in: HEROES.map((hero) => hero.name) } },
      ],
    },
    select: { id: true, name: true },
  })

  for (const hero of HEROES) {
    const matches = characters.filter(
      (character) => character.id === hero.id || character.name === hero.name,
    )

    if (matches.length !== 1 || matches[0]?.name !== hero.name) {
      throw new Error(`еоднозначная запись героя ${hero.id}`)
    }
  }
}

/**
 * озвращает фактический идентификатор героя в .
 * оддерживает ранее созданные записи с автоматически выданным ID.
 */
export async function resolveCharacterId(db: CharacterCatalogClient, hero: Hero): Promise<string> {
  await db.character.createMany({
    data: [buildCharacterData(hero)],
    skipDuplicates: true,
  })

  const characters = await db.character.findMany({
    where: {
      OR: [{ id: hero.id }, { name: hero.name }],
    },
    select: { id: true, name: true },
  })

  const character = characters[0]

  if (characters.length !== 1 || !character || character.name !== hero.name) {
    throw new Error(`е удалось сопоставить героя ${hero.id} с `)
  }

  return character.id
}
