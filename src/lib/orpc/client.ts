'use client'

import type { RouterClient } from '@orpc/server'
import { createORPCClient } from '@orpc/client'
import { RPCLink } from '@orpc/client/fetch'

import type { AppRouter } from '@/server/orpc/router'

const DEFAULT_ENDPOINT = process.env.NEXT_PUBLIC_ORPC_ENDPOINT ?? '/api/orpc'
const FALLBACK_ORIGIN = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000'

function resolveEndpoint(endpoint: string) {
  if (/^https?:\/\//.test(endpoint)) {
    return endpoint
  }

  // ブラウザ環境では現在のオリジンを基準に絶対URLへ変換する。
  if (typeof window !== 'undefined' && window.location) {
    return new URL(endpoint, window.location.origin).toString()
  }

  // SSRなどでwindowがない場合は環境変数またはローカルホストを基準にする。
  return new URL(endpoint, FALLBACK_ORIGIN).toString()
}

// ユーザーIDごとにクライアントを生成し、ヘッダーへ付与するユーティリティ。
export function createOrpcClient(userId: string, endpoint: string = DEFAULT_ENDPOINT): RouterClient<AppRouter> {
  const link = new RPCLink({
    url: resolveEndpoint(endpoint),
    headers: { 'x-user-id': userId },
  })

  return createORPCClient<AppRouter>(link)
}
