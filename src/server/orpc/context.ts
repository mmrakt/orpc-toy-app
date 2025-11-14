import { ORPCError, os } from '@orpc/server'

export type RequestContext = {
  headers: Record<string, string>
}

export type AuthedContext = RequestContext & { userId: string }

// すべてのハンドラで共有する基本のprocedure。
export const baseProcedure = os.$context<RequestContext>()

// x-user-idを検証し、以降のhandlerで参照できるようにする。
export const authedProcedure = baseProcedure.use(({ context, next }) => {
  const userId = context.headers['x-user-id']?.trim()
  if (!userId) {
    throw new ORPCError('UNAUTHORIZED', 'x-user-idヘッダーが必要です')
  }

  return next({ context: { ...context, userId } })
})

export function toContextHeaders(headers: Headers): Record<string, string> {
  const result: Record<string, string> = {}
  headers.forEach((value, key) => {
    result[key.toLowerCase()] = value
  })
  return result
}
