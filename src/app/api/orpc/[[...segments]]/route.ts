import { RPCHandler } from '@orpc/server/fetch'

import { toContextHeaders } from '@/server/orpc/context'
import { router } from '@/server/orpc/router'

const rpcHandler = new RPCHandler(router)

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

async function handleRequest(request: Request) {
  const result = await rpcHandler.handle(request, {
    context: { headers: toContextHeaders(request.headers) },
  })

  if (!result.matched) {
    return new Response('No procedure matched', { status: 404 })
  }

  return result.response
}

export { handleRequest as POST, handleRequest as GET, handleRequest as OPTIONS }
