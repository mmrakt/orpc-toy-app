import { randomUUID } from 'node:crypto'

import type {
  Session,
  SessionCreateInput,
  SessionListInput,
  SessionListResult,
  SessionStats,
  SessionStatsInput,
  TodoNote,
} from '@/lib/validation/session'
import {
  SessionCreateInputSchema,
  TodoNoteSchema,
  SessionStatsSchema,
  SessionListOutputSchema,
} from '@/lib/validation/session'

// In-memory リポジトリ。学習用途なのでプロセス生存中のみ保持する。
class SessionStore {
  #sessions = new Map<string, Session[]>()

  #read(userId: string) {
    const existing = this.#sessions.get(userId)
    if (existing) {
      return existing
    }

    const seeded: Session[] = []
    this.#sessions.set(userId, seeded)
    return seeded
  }

  list(userId: string, input: SessionListInput): SessionListResult {
    const sessions = this.#read(userId)
    const filtered = input.topic
      ? sessions.filter((session) => session.topic === input.topic)
      : sessions
    const cursorIndex = input.cursor
      ? filtered.findIndex((session) => session.id === input.cursor) + 1
      : 0
    const start = cursorIndex > 0 ? cursorIndex : 0
    const items = filtered.slice(start, start + input.limit)
    const lastItem = items.at(-1)
    const hasMore = filtered.length > start + items.length

    return SessionListOutputSchema.parse({
      items,
      nextCursor: hasMore && lastItem ? lastItem.id : null,
    })
  }

  create(userId: string, input: SessionCreateInput): Session {
    const parsed = SessionCreateInputSchema.parse(input)
    const now = new Date()
    const memo = parsed.memo?.trim() || undefined
    const session: Session = {
      id: randomUUID(),
      topic: parsed.topic,
      minutes: parsed.minutes,
      memo: memo && memo.length > 0 ? memo : undefined,
      createdAt: now.toISOString(),
    }

    const sessions = this.#read(userId)
    sessions.unshift(session)
    if (sessions.length > 20) {
      sessions.length = 20
    }

    return session
  }

  stats(userId: string, input: SessionStatsInput): SessionStats {
    const sessions = this.#read(userId)
    const threshold = Date.now() - input.recentDays * 24 * 60 * 60 * 1000
    const recentSessions = sessions.filter(
      (session) => new Date(session.createdAt).getTime() >= threshold,
    )

    const aggregate = recentSessions.reduce<Record<string, { minutes: number; count: number }>>(
      (acc, session) => {
        const current = acc[session.topic] ?? { minutes: 0, count: 0 }
        current.minutes += session.minutes
        current.count += 1
        acc[session.topic] = current
        return acc
      },
      {},
    )

    const byTopic = Object.entries(aggregate)
      .map(([topic, value]) => ({ topic, minutes: value.minutes, count: value.count }))
      .sort((a, b) => b.minutes - a.minutes)

    const totalMinutes = recentSessions.reduce((sum, session) => sum + session.minutes, 0)

    return SessionStatsSchema.parse({
      totalMinutes,
      totalSessions: recentSessions.length,
      byTopic,
    })
  }

  todos(userId: string): TodoNote[] {
    const sessions = this.#read(userId)
    const notes = sessions
      .filter((session) => Boolean(session.memo) && session.memo?.toUpperCase().includes('TODO'))
      .slice(0, 5)
      .map((session) => ({
        id: session.id,
        topic: session.topic,
        memo: session.memo,
        createdAt: session.createdAt,
      }))

    return TodoNoteSchema.array().parse(notes)
  }
}

export const sessionStore = new SessionStore()
