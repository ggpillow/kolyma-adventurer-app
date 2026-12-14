import 'dotenv/config'
import { createServer } from 'node:http'
import { networkInterfaces } from 'node:os'
import next from 'next'
import { Server, type Socket } from 'socket.io'
import {
  GameError,
  getSessionSnapshot,
  participantByToken,
  startSession,
  finishSession,
  takeCharacter,
  releaseCharacter,
  advancePhase,
  collectCampsite,
  openParagraph,
  castVote,
  withdrawVote,
  decide,
  craftItem,
  useItem,
  giveCard,
  discardCard,
  explore,
  openChest,
  drawWater,
  startEncounter,
  attack,
  flee,
  endEncounter,
  spawnPursuer,
  stepPursuer,
  catchUp,
} from './lib/game'
import { passLeader } from './lib/game/turn'
import { attemptCraft, markCampsite } from './lib/game/table'
import { prisma } from './lib/prisma'
import type {
  ClientToServerEvents,
  InterServerEvents,
  ServerToClientEvents,
  SocketData,
} from './shared/events'

type GameSocket = Socket<ClientToServerEvents, ServerToClientEvents, InterServerEvents, SocketData>

const dev = process.env.NODE_ENV !== 'production'
const host = process.env.HOST ?? '0.0.0.0'
const port = Number(process.env.PORT ?? 3000)

const app = next({ dev })
const handle = app.getRequestHandler()

const roomOf = (code: string) => `session:${code.toUpperCase()}`

function lanAddresses() {
  const result: string[] = []
  for (const list of Object.values(networkInterfaces())) {
    for (const item of list ?? []) {
      if (item.family === 'IPv4' && !item.internal) result.push(item.address)
    }
  }
  return result
}

async function main() {
  await app.prepare()

  const httpServer = createServer((request, response) => {
    if (request.url === '/health') {
      response.writeHead(200, { 'Content-Type': 'application/json' })
      response.end(JSON.stringify({ ok: true, socket: true }))
      return
    }
    void handle(request, response)
  })

  const io = new Server<ClientToServerEvents, ServerToClientEvents, InterServerEvents, SocketData>(
    httpServer,
    {
      path: '/socket.io',
      // Иначе socket.io обрывает чужие websocket-подключения и ломает горячую перезагрузку Next
      destroyUpgrade: false,
    },
  )

  async function broadcastState(code: string) {
    const snapshot = await getSessionSnapshot(code)
    io.to(roomOf(code)).emit('state', snapshot)
  }

  function fail(socket: GameSocket, error: unknown) {
    if (error instanceof GameError) {
      socket.emit('game:error', { code: error.code, message: error.message })
      return
    }
    console.error('[socket]', error)
    socket.emit('game:error', { code: 'INTERNAL', message: 'Внутренняя ошибка сервера' })
  }

  function handler<T>(socket: GameSocket, run: (data: SocketData, payload: T) => Promise<unknown>) {
    return async (payload?: T) => {
      const data = socket.data
      if (!data?.sessionCode) {
        socket.emit('game:error', {
          code: 'NOT_A_PARTICIPANT',
          message: 'Сначала войдите в партию',
        })
        return
      }
      try {
        await run(data, payload as T)
        await broadcastState(data.sessionCode)
      } catch (error) {
        fail(socket, error)
      }
    }
  }

  io.on('connection', (socket: GameSocket) => {
    socket.on('session:join', async (payload, ack) => {
      try {
        const participant = await participantByToken(payload.token)

        if (!participant) {
          socket.emit('game:error', {
            code: 'NOT_A_PARTICIPANT',
            message: 'Токен не найден, войдите в партию заново',
          })
          return
        }

        socket.data = {
          participantId: participant.id,
          sessionId: participant.sessionId,
          sessionCode: participant.session.code,
          seat: participant.seat,
        }

        const room = roomOf(participant.session.code)
        await socket.join(room)

        await prisma.participant.update({
          where: { id: participant.id },
          data: { connected: true, lastSeenAt: new Date() },
        })

        io.to(room).emit('presence', { participantId: participant.id, connected: true })
        await broadcastState(participant.session.code)
        ack?.()
      } catch (error) {
        fail(socket, error)
      }
    })

    socket.on('session:leave', async () => {
      const data = socket.data
      if (!data?.participantId) return
      try {
        await prisma.participant.update({
          where: { id: data.participantId },
          data: { connected: false, lastSeenAt: new Date() },
        })
        io.to(roomOf(data.sessionCode)).emit('presence', {
          participantId: data.participantId,
          connected: false,
        })
        await socket.leave(roomOf(data.sessionCode))
      } catch (error) {
        console.error('[socket] leave', error)
      }
    })

    // Ничего не меняет — handler сам разошлёт свежее состояние всем за столом
    socket.on(
      'session:sync',
      handler(socket, async () => {}),
    )

    socket.on('state:request', async () => {
      const data = socket.data
      if (!data?.sessionCode) return
      try {
        socket.emit('state', await getSessionSnapshot(data.sessionCode))
      } catch (error) {
        fail(socket, error)
      }
    })

    socket.on(
      'session:start',
      handler(socket, async (d) => {
        await startSession({ sessionCode: d.sessionCode, actorId: d.participantId })
      }),
    )

    socket.on(
      'session:finish',
      handler<{ reason?: string }>(socket, async (d, p) => {
        await finishSession({
          sessionCode: d.sessionCode,
          actorId: d.participantId,
          reason: p?.reason,
        })
      }),
    )

    socket.on(
      'character:take',
      handler<{ characterId: string }>(socket, async (d, p) => {
        await takeCharacter({
          sessionCode: d.sessionCode,
          participantId: d.participantId,
          characterId: p.characterId,
        })
      }),
    )

    socket.on(
      'character:release',
      handler<{ characterStateId: string }>(socket, async (d, p) => {
        await releaseCharacter({
          sessionCode: d.sessionCode,
          participantId: d.participantId,
          characterStateId: p.characterStateId,
        })
      }),
    )

    socket.on(
      'phase:advance',
      handler(socket, async (d) => {
        await advancePhase({ sessionCode: d.sessionCode, actorId: d.participantId })
      }),
    )

    socket.on(
      'campsite:collect',
      handler(socket, async (d) => {
        await collectCampsite({ sessionCode: d.sessionCode, actorId: d.participantId })
      }),
    )

    socket.on('campsite:mark', async (payload) => {
      const data = socket.data
      if (!data?.sessionCode) return
      try {
        const result = await markCampsite({
          sessionCode: data.sessionCode,
          actorId: data.participantId,
          delta: payload?.delta === -1 ? -1 : 1,
        })
        if (!result.ok) {
          socket.emit('game:error', { code: 'CAMPSITE_LIMIT', message: result.message })
          return
        }
        await broadcastState(data.sessionCode)
      } catch (error) {
        fail(socket, error)
      }
    })

    socket.on(
      'leader:pass',
      handler<{ toParticipantId: string }>(socket, async (d, p) => {
        await passLeader({
          sessionCode: d.sessionCode,
          actorId: d.participantId,
          toParticipantId: p.toParticipantId,
        })
      }),
    )

    socket.on(
      'paragraph:open',
      handler<{ paragraphNo: number }>(socket, async (d, p) => {
        await openParagraph({
          sessionCode: d.sessionCode,
          actorId: d.participantId,
          paragraphNo: p.paragraphNo,
        })
      }),
    )

    socket.on(
      'vote:cast',
      handler<{ choiceId: string }>(socket, async (d, p) => {
        await castVote({
          sessionCode: d.sessionCode,
          participantId: d.participantId,
          choiceId: p.choiceId,
        })
      }),
    )

    socket.on(
      'vote:withdraw',
      handler(socket, async (d) => {
        await withdrawVote({ sessionCode: d.sessionCode, participantId: d.participantId })
      }),
    )

    socket.on(
      'decision:make',
      handler<{ choiceId: string }>(socket, async (d, p) => {
        await decide({ sessionCode: d.sessionCode, actorId: d.participantId, choiceId: p.choiceId })
      }),
    )

    socket.on('craft:attempt', async (payload) => {
      const data = socket.data
      if (!data?.sessionCode) return
      try {
        const resources = Array.isArray(payload?.resources)
          ? payload.resources.map(String).slice(0, 4)
          : []
        const { result, actor } = await attemptCraft({
          sessionCode: data.sessionCode,
          actorId: data.participantId,
          resources,
        })

        socket.emit('craft:result', result)

        if (result.ok && result.discovered) {
          io.to(roomOf(data.sessionCode)).emit('craft:discovered', {
            name: result.name,
            byId: actor.id,
            byName: actor.name,
          })
        }
      } catch (error) {
        fail(socket, error)
      }
    })

    socket.on(
      'craft:make',
      handler<{ recipeId: string; characterStateId?: string }>(socket, async (d, p) => {
        await craftItem({
          sessionCode: d.sessionCode,
          participantId: d.participantId,
          recipeId: p.recipeId,
          characterStateId: p.characterStateId,
        })
      }),
    )

    socket.on(
      'item:use',
      handler<{ cardId: string; characterStateId?: string }>(socket, async (d, p) => {
        await useItem({
          sessionCode: d.sessionCode,
          participantId: d.participantId,
          cardId: p.cardId,
          characterStateId: p.characterStateId,
        })
      }),
    )

    socket.on(
      'card:give',
      handler<{ cardId: string; toParticipantId: string }>(socket, async (d, p) => {
        await giveCard({
          sessionCode: d.sessionCode,
          participantId: d.participantId,
          cardId: p.cardId,
          toParticipantId: p.toParticipantId,
        })
      }),
    )

    socket.on(
      'card:discard',
      handler<{ cardId: string }>(socket, async (d, p) => {
        await discardCard({
          sessionCode: d.sessionCode,
          participantId: d.participantId,
          cardId: p.cardId,
        })
      }),
    )

    socket.on(
      'action:explore',
      handler<{ die: number; characterStateId?: string }>(socket, async (d, p) => {
        await explore({
          sessionCode: d.sessionCode,
          participantId: d.participantId,
          die: p.die,
          characterStateId: p.characterStateId,
        })
      }),
    )

    socket.on(
      'action:chest',
      handler<{ die: number; characterStateId?: string }>(socket, async (d, p) => {
        await openChest({
          sessionCode: d.sessionCode,
          participantId: d.participantId,
          die: p.die,
          characterStateId: p.characterStateId,
        })
      }),
    )

    socket.on(
      'action:water',
      handler<{ characterStateId?: string }>(socket, async (d, p) => {
        await drawWater({
          sessionCode: d.sessionCode,
          participantId: d.participantId,
          characterStateId: p?.characterStateId,
        })
      }),
    )

    socket.on(
      'encounter:start',
      handler<{ enemyId?: string; ancientId?: string }>(socket, async (d, p) => {
        await startEncounter({
          sessionCode: d.sessionCode,
          actorId: d.participantId,
          enemyId: p?.enemyId,
          ancientId: p?.ancientId,
        })
      }),
    )

    socket.on(
      'encounter:attack',
      handler<{ white: number; black: number; bonus?: number; characterStateId?: string }>(
        socket,
        async (d, p) => {
          await attack({
            sessionCode: d.sessionCode,
            participantId: d.participantId,
            white: p.white,
            black: p.black,
            bonus: p.bonus,
            characterStateId: p.characterStateId,
          })
        },
      ),
    )

    socket.on(
      'encounter:flee',
      handler<{ die: number; characterStateId?: string }>(socket, async (d, p) => {
        await flee({
          sessionCode: d.sessionCode,
          participantId: d.participantId,
          die: p.die,
          characterStateId: p.characterStateId,
        })
      }),
    )

    socket.on(
      'encounter:end',
      handler<{ status?: 'VICTORY' | 'DEFEAT' | 'FLED' }>(socket, async (d, p) => {
        await endEncounter({
          sessionCode: d.sessionCode,
          actorId: d.participantId,
          status: p?.status,
        })
      }),
    )

    socket.on(
      'pursuer:spawn',
      handler<{ locationNote?: string }>(socket, async (d, p) => {
        await spawnPursuer({
          sessionCode: d.sessionCode,
          actorId: d.participantId,
          locationNote: p?.locationNote,
        })
      }),
    )

    socket.on(
      'pursuer:step',
      handler<{ pursuerId: string; step: 1 | 2 }>(socket, async (d, p) => {
        await stepPursuer({
          sessionCode: d.sessionCode,
          actorId: d.participantId,
          pursuerId: p.pursuerId,
          step: p.step,
        })
      }),
    )

    socket.on(
      'pursuer:catch-up',
      handler<{ pursuerId: string }>(socket, async (d, p) => {
        await catchUp({
          sessionCode: d.sessionCode,
          actorId: d.participantId,
          pursuerId: p.pursuerId,
        })
      }),
    )

    socket.on('disconnect', async () => {
      const data = socket.data
      if (!data?.participantId) return
      try {
        await prisma.participant.update({
          where: { id: data.participantId },
          data: { connected: false, lastSeenAt: new Date() },
        })
        io.to(roomOf(data.sessionCode)).emit('presence', {
          participantId: data.participantId,
          connected: false,
        })
        await broadcastState(data.sessionCode)
      } catch (error) {
        console.error('[socket] disconnect', error)
      }
    })
  })

  httpServer.listen(port, host, () => {
    const addresses = lanAddresses()
    console.log('')
    console.log(`  На этом компьютере:  http://localhost:${port}`)
    if (addresses.length > 0) {
      for (const address of addresses) {
        console.log(`  С телефона:          http://${address}:${port}`)
      }
    } else {
      console.log('  Сеть не найдена — телефон не подключится. Проверь Wi-Fi.')
    }
    console.log('')
  })
}

main().catch((error) => {
  console.error('Сервер не запустился:', error)
  process.exit(1)
})
