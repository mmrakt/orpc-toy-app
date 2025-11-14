'use client'

import type { FormEvent } from 'react'
import { useCallback, useEffect, useMemo, useState, useTransition } from 'react'

import { createOrpcClient } from '@/lib/orpc/client'
import type { Session, SessionStats, TodoNote } from '@/lib/validation/session'

const defaultUserId = 'learner-a'
const formatter = new Intl.DateTimeFormat('ja-JP', {
  month: 'short',
  day: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
})

export default function HomePage() {
  const [userIdDraft, setUserIdDraft] = useState(defaultUserId)
  const [userId, setUserId] = useState(defaultUserId)
  const client = useMemo(() => createOrpcClient(userId), [userId])

  const [filterDraft, setFilterDraft] = useState('')
  const [activeFilter, setActiveFilter] = useState('')

  const [sessions, setSessions] = useState<Session[]>([])
  const [stats, setStats] = useState<SessionStats | null>(null)
  const [todos, setTodos] = useState<TodoNote[]>([])
  const [nextCursor, setNextCursor] = useState<string | null>(null)
  const [isHydrating, setIsHydrating] = useState(true)
  const [isAppending, setIsAppending] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [form, setForm] = useState({ topic: '', minutes: '30', memo: '' })
  const [isPending, startTransition] = useTransition()

  const refresh = useCallback(
    async (options?: { cursor?: string | null; append?: boolean }) => {
      setError(null)

      if (options?.append) {
        setIsAppending(true)
      } else {
        setIsHydrating(true)
      }

      try {
        const [listResult, statsResult, todosResult] = await Promise.all([
          client.session.list({
            limit: 5,
            cursor: options?.cursor ?? undefined,
            topic: activeFilter || undefined,
          }),
          client.session.stats({ recentDays: 7 }),
          client.session.todos(),
        ])

        setNextCursor(listResult.nextCursor)
        setSessions((prev) => (options?.append ? [...prev, ...listResult.items] : listResult.items))
        setStats(statsResult)
        setTodos(todosResult)
      } catch (err) {
        console.error(err)
        setError(err instanceof Error ? err.message : '不明なエラーが発生しました')
      } finally {
        if (options?.append) {
          setIsAppending(false)
        } else {
          setIsHydrating(false)
        }
      }
    },
    [client, activeFilter],
  )

  useEffect(() => {
    void refresh()
  }, [refresh])

  const handleSubmit = useCallback(
    (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault()
      setMessage(null)
      setError(null)

      startTransition(() => {
        void (async () => {
          try {
            await client.session.create({
              topic: form.topic.trim(),
              minutes: Number(form.minutes),
              memo: form.memo.trim() ? form.memo.trim() : undefined,
            })
            setMessage('セッションを登録しました')
            setForm({ topic: '', minutes: '30', memo: '' })
            await refresh()
          } catch (err) {
            console.error(err)
            setError(err instanceof Error ? err.message : '登録に失敗しました')
          }
        })()
      })
    },
    [client, form, refresh, startTransition],
  )

  const handleLoadMore = useCallback(() => {
    if (!nextCursor) return
    void refresh({ cursor: nextCursor, append: true })
  }, [nextCursor, refresh])

  const canSubmit = form.topic.trim().length > 0 && Number(form.minutes) > 0

  return (
    <main className="min-h-screen bg-zinc-50 px-4 py-10 text-zinc-900">
      <div className="mx-auto flex max-w-5xl flex-col gap-8">
        <header className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="text-sm text-zinc-500">oRPC Study Companion</p>
              <h1 className="text-2xl font-semibold">学習セッションダッシュボード</h1>
            </div>
            <form
              className="flex flex-col gap-2 md:flex-row"
              onSubmit={(event) => {
                event.preventDefault()
                setUserId(userIdDraft.trim() || defaultUserId)
              }}
            >
              <label className="flex flex-1 flex-col text-sm text-zinc-600">
                ユーザーID
                <input
                  className="mt-1 rounded-lg border border-zinc-300 px-3 py-2 text-base"
                  value={userIdDraft}
                  onChange={(event) => setUserIdDraft(event.target.value)}
                  placeholder="learner-a"
                />
              </label>
              <button
                type="submit"
                className="h-11 rounded-lg bg-zinc-900 px-4 text-sm font-semibold text-white disabled:opacity-60"
                disabled={isHydrating}
              >
                切り替え
              </button>
            </form>
          </div>
          {message && <p className="mt-3 text-sm text-emerald-600">{message}</p>}
          {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
        </header>

        <section className="grid gap-6 md:grid-cols-[2fr_1fr]">
          <article className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold">セッション登録</h2>
            <form className="mt-4 grid gap-4" onSubmit={handleSubmit}>
              <label className="flex flex-col text-sm text-zinc-600">
                トピック
                <input
                  className="mt-1 rounded-lg border border-zinc-300 px-3 py-2 text-base"
                  value={form.topic}
                  onChange={(event) => setForm((prev) => ({ ...prev, topic: event.target.value }))}
                  placeholder="TypeScript"
                />
              </label>
              <label className="flex flex-col text-sm text-zinc-600">
                学習時間 (分)
                <input
                  type="number"
                  className="mt-1 rounded-lg border border-zinc-300 px-3 py-2 text-base"
                  value={form.minutes}
                  onChange={(event) => setForm((prev) => ({ ...prev, minutes: event.target.value }))}
                  min={5}
                  max={600}
                />
              </label>
              <label className="flex flex-col text-sm text-zinc-600">
                メモ
                <textarea
                  className="mt-1 min-h-[80px] rounded-lg border border-zinc-300 px-3 py-2 text-base"
                  value={form.memo}
                  onChange={(event) => setForm((prev) => ({ ...prev, memo: event.target.value }))}
                  placeholder="TODO: 例題を仕上げる"
                />
              </label>
              <div className="flex items-center justify-between gap-3">
                <button
                  type="submit"
                  className="rounded-lg bg-emerald-600 px-5 py-2 text-sm font-semibold text-white disabled:opacity-50"
                  disabled={!canSubmit || isPending}
                >
                  {isPending ? '送信中...' : '記録する'}
                </button>
                <span className="text-xs text-zinc-500">すべての通信はoRPC経由で実行</span>
              </div>
            </form>
          </article>

          <aside className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold">直近7日の統計</h2>
            {stats ? (
              <div className="mt-4 space-y-2 text-sm">
                <p>
                  合計学習時間: <span className="font-semibold">{stats.totalMinutes} 分</span>
                </p>
                <p>
                  セッション数: <span className="font-semibold">{stats.totalSessions} 件</span>
                </p>
                <div>
                  <p className="text-xs text-zinc-500">トピック別トップ</p>
                  <ul className="mt-2 space-y-1">
                    {stats.byTopic.slice(0, 3).map((topic) => (
                      <li key={topic.topic} className="flex items-center justify-between text-sm">
                        <span>{topic.topic}</span>
                        <span className="text-zinc-500">{topic.minutes}分 / {topic.count}回</span>
                      </li>
                    ))}
                    {stats.byTopic.length === 0 && <li className="text-zinc-500">まだデータがありません</li>}
                  </ul>
                </div>
              </div>
            ) : (
              <p className="mt-4 text-sm text-zinc-500">読込中...</p>
            )}
          </aside>
        </section>

        <section className="grid gap-6 md:grid-cols-[2fr_1fr]">
          <article className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
            <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
              <div>
                <h2 className="text-lg font-semibold">セッション一覧</h2>
                <p className="text-sm text-zinc-500">最新5件ずつ取得します</p>
              </div>
              <form
                className="flex flex-col gap-2 text-sm text-zinc-600 md:flex-row md:items-end"
                onSubmit={(event) => {
                  event.preventDefault()
                  setActiveFilter(filterDraft.trim())
                }}
              >
                <label className="flex flex-1 flex-col">
                  トピックで絞り込み
                  <input
                    className="mt-1 rounded-lg border border-zinc-300 px-3 py-2 text-base"
                    value={filterDraft}
                    onChange={(event) => setFilterDraft(event.target.value)}
                    placeholder="React"
                  />
                </label>
                <button
                  type="submit"
                  className="h-11 rounded-lg bg-zinc-900 px-4 text-sm font-semibold text-white"
                  disabled={isHydrating}
                >
                  適用
                </button>
              </form>
            </div>

            {isHydrating && sessions.length === 0 ? (
              <p className="mt-6 text-sm text-zinc-500">読込中...</p>
            ) : sessions.length === 0 ? (
              <p className="mt-6 text-sm text-zinc-500">まだ記録がありません</p>
            ) : (
              <ul className="mt-6 space-y-3">
                {sessions.map((session) => (
                  <li
                    key={session.id}
                    className="rounded-xl border border-zinc-200 px-4 py-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-semibold">{session.topic}</span>
                      <span className="text-xs text-zinc-500">{formatter.format(new Date(session.createdAt))}</span>
                    </div>
                    <div className="mt-1 text-sm text-zinc-700">{session.minutes} 分</div>
                    {session.memo && (
                      <p className="mt-1 text-sm text-zinc-500">{session.memo}</p>
                    )}
                  </li>
                ))}
              </ul>
            )}

            <div className="mt-4 flex items-center gap-3">
              <button
                className="rounded-lg border border-zinc-300 px-4 py-2 text-sm disabled:opacity-50"
                onClick={handleLoadMore}
                disabled={!nextCursor || isAppending}
              >
                {isAppending ? '読込中...' : 'さらに読み込む'}
              </button>
              {activeFilter && (
                <button
                  className="text-sm text-zinc-500 underline"
                  onClick={() => {
                    setFilterDraft('')
                    setActiveFilter('')
                  }}
                >
                  フィルター解除
                </button>
              )}
            </div>
          </article>

          <aside className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold">TODOメモ</h2>
            {todos.length === 0 ? (
              <p className="mt-4 text-sm text-zinc-500">TODO付きのメモはありません</p>
            ) : (
              <ul className="mt-4 space-y-3">
                {todos.map((todo) => (
                  <li key={todo.id} className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3">
                    <p className="text-sm font-semibold text-amber-900">{todo.topic}</p>
                    <p className="text-sm text-amber-800">{todo.memo}</p>
                    <p className="mt-1 text-xs text-amber-600">{formatter.format(new Date(todo.createdAt))}</p>
                  </li>
                ))}
              </ul>
            )}
          </aside>
        </section>
      </div>
    </main>
  )
}
