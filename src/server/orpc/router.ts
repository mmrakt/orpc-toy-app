import {
  SessionCreateInputSchema,
  SessionListInputSchema,
  SessionListOutputSchema,
  SessionSchema,
  SessionStatsInputSchema,
  SessionStatsSchema,
  TodoNoteSchema,
} from '@/lib/validation/session'
import { authedProcedure } from '@/server/orpc/context'
import { sessionStore } from '@/server/orpc/storage'

// セッション一覧取得。トピックフィルタと簡易ページングをサポート。
export const listSessions = authedProcedure
  .input(SessionListInputSchema)
  .output(SessionListOutputSchema)
  .handler(async ({ input, context }) => {
    return sessionStore.list(context.userId, input)
  })

// セッション登録。サーバー側でID/タイムスタンプを付与。
export const createSession = authedProcedure
  .input(SessionCreateInputSchema)
  .output(SessionSchema)
  .handler(async ({ input, context }) => {
    return sessionStore.create(context.userId, input)
  })

// 指定日数の統計を集計。
export const getStats = authedProcedure
  .input(SessionStatsInputSchema)
  .output(SessionStatsSchema)
  .handler(async ({ input, context }) => {
    return sessionStore.stats(context.userId, input)
  })

// TODOメモを抽出。
export const listTodoNotes = authedProcedure
  .output(TodoNoteSchema.array())
  .handler(async ({ context }) => {
    return sessionStore.todos(context.userId)
  })

export const router = {
  session: {
    list: listSessions,
    create: createSession,
    stats: getStats,
    todos: listTodoNotes,
  },
}

export type AppRouter = typeof router
