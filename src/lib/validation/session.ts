import { z } from 'zod'

// 学習セッション1件分の基本スキーマ。作成日時はISO文字列で扱う。
export const SessionSchema = z.object({
  id: z.string(),
  topic: z.string().min(1, 'トピックは1文字以上で入力してください'),
  minutes: z
    .number()
    .int('学習時間は整数で指定してください')
    .min(5, '学習時間は5分以上を指定してください')
    .max(600, '学習時間は10時間以内で指定してください'),
  memo: z.string().max(280, 'メモは280文字以内で入力してください').optional(),
  createdAt: z.string().datetime(),
})

export type Session = z.infer<typeof SessionSchema>

// 作成API用の入力定義。IDと作成日時はサーバー側で付与する。
export const SessionCreateInputSchema = z.object({
  topic: SessionSchema.shape.topic,
  minutes: SessionSchema.shape.minutes,
  memo: SessionSchema.shape.memo,
})

// 一覧取得の入力・出力スキーマ。
export const SessionListInputSchema = z.object({
  limit: z.number().int().min(1).max(20).default(5),
  cursor: z.string().optional(),
  topic: z.string().optional(),
})

export const SessionListOutputSchema = z.object({
  items: z.array(SessionSchema),
  nextCursor: z.string().nullable(),
})

// 統計情報のスキーマ。
const TopicStatsSchema = z.object({
  topic: z.string(),
  minutes: z.number().int(),
  count: z.number().int(),
})

export const SessionStatsInputSchema = z.object({
  recentDays: z.number().int().min(1).max(30).default(7),
})

export const SessionStatsSchema = z.object({
  totalMinutes: z.number().int(),
  totalSessions: z.number().int(),
  byTopic: z.array(TopicStatsSchema),
})

// TODOメモ一覧スキーマ。
export const TodoNoteSchema = SessionSchema.pick({
  id: true,
  topic: true,
  memo: true,
  createdAt: true,
})

export type SessionStats = z.infer<typeof SessionStatsSchema>
export type SessionListResult = z.infer<typeof SessionListOutputSchema>
export type TodoNote = z.infer<typeof TodoNoteSchema>
export type SessionCreateInput = z.infer<typeof SessionCreateInputSchema>
export type SessionListInput = z.infer<typeof SessionListInputSchema>
export type SessionStatsInput = z.infer<typeof SessionStatsInputSchema>
