# oRPC学習トイアプリ設計書

## プロジェクト概要
- **プロジェクト名**: oRPC Study Companion
- **目的**: oRPCの基本要素（Router定義、コンテキスト、OpenAPI生成、型安全なクライアント）を Next.js App Router 上で体験できる小規模アプリを提供する。
- **ユースケース**: 学習者が1日の勉強セッションを記録し、直近の統計と未完了メモを確認する。

## 想定機能
1. **セッション一覧表示**: 直近の記録を表示し、トピックでフィルタリング。
2. **セッション登録**: 学習トピック、所要時間、メモを登録。ヘッダー `x-user-id` で簡易的にユーザー切り替え。
3. **統計取得**: 合計学習時間・トピック別回数を要約。
4. **未整理メモ抽出**: メモに `TODO:` が含まれるセッションを抽出。

## 技術構成
- **フロントエンド**: Next.js 16 + React 19（App Router、Server Actions）
  - UIはTailwind CSS 4系のレイヤーを最小限で利用。
  - すべてのデータ操作は oRPC クライアント経由で実施。
- **サーバ**: `@orpc/server` を Next.js の Route Handler (`app/api/orpc/route.ts`) から呼び出す構成。
  - In-memory ストレージ（セッションは `Map<string, Session[]>` で管理）。
  - Middleware で `x-user-id` を検証し、リクエストコンテキストに注入。
- **バリデーション**: `zod` + `@orpc/zod`。入力・出力スキーマを定義し、後段の OpenAPI 生成へ流用。
- **OpenAPI**: `@orpc/openapi` + `@orpc/zod` で `scripts/generate-openapi.ts` を用意し、`openapi/schema.json` を生成。

## ルーター構成
```
router = {
  session: {
    list: listSessions,
    create: createSession,
    stats: getStats,
    todos: listTodoNotes,
  }
}
```
- すべて `SessionSchema` を基準に入出力を定義。
- `createSession` では `context.userId` を必須とし、メモ自動整形ロジックを middleware で挿入。

## oRPCで学べるポイント
- `os.$context()` + middleware でリクエストごとのユーザー識別。
- `os.input()` / `os.output()` で end-to-end 型安全を担保。
- `RPCHandler` を Next.js Route に組み込み、App Router から fetch。
- `createORPCClient` + React クライアントで型安全 fetch。
- OpenAPI 生成スクリプトと `schema.json` をセット。

## UIフロー
1. 画面上部フォームで `topic`, `minutes`, `memo` を入力 → `session.create` 呼び出し。
2. 成功後に `session.list` と `session.stats` を再取得。
3. サイドカードに `TODO` メモ一覧を表示し、`x-user-id` の入力欄で簡易ユーザー切替。

## ディレクトリ計画
```
src/
  app/
    api/orpc/route.ts        # oRPCエンドポイント
    actions/orpc-client.ts   # クライアントシングルトン
    page.tsx                 # メインUI
  server/
    orpc/router.ts           # Router定義
    orpc/context.ts          # context 型と middleware
    orpc/storage.ts          # In-memory Repository
  lib/
    validation/session.ts    # zod スキーマ
scripts/
  generate-openapi.ts
openapi/
  schema.json
```

## データモデル
```
Session {
  id: string
  topic: string
  minutes: number
  memo?: string
  createdAt: string (ISO)
}
```
- `userId` ごとに配列を分け、最大 20 件を保持。
- `list` は `cursor`/`limit` でページング、`stats` は `recentDays` をオプションに。

## バリデーション/エラーハンドリング
- `ORPCError('UNAUTHORIZED')` を `x-user-id` 未指定時に返す。
- 入力値エラーは zod が400相当のレスポンスを生成。
- 予期せぬ例外で 500 を返し、クライアント側でメッセージ表示。

## 成功指標
- フロントから `session.create` を呼ぶと型推論が効くこと。
- `pnpm openapi` 実行で `openapi/schema.json` が生成されること。
- 別ユーザーIDを入力するとデータが独立して扱われること。
