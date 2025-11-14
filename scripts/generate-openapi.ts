import { mkdir, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'

import { OpenAPIGenerator } from '@orpc/openapi'
import { ZodToJsonSchemaConverter } from '@orpc/zod/zod4'

import { router } from '@/server/orpc/router'

async function main() {
  const generator = new OpenAPIGenerator({
    schemaConverters: [new ZodToJsonSchemaConverter()],
  })

  const spec = await generator.generate(router, {
    info: {
      title: 'oRPC Study Companion',
      version: '0.1.0',
      description: '学習セッションAPIのOpenAPIスキーマ',
    },
  })

  const outputDir = resolve(process.cwd(), 'openapi')
  await mkdir(outputDir, { recursive: true })
  await writeFile(resolve(outputDir, 'schema.json'), JSON.stringify(spec, null, 2), 'utf-8')
  console.log('OpenAPI schemaを openapi/schema.json へ出力しました')
}

main().catch((error) => {
  console.error('OpenAPI生成に失敗しました', error)
  process.exit(1)
})
