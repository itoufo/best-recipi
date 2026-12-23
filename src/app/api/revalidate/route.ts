import { revalidatePath } from 'next/cache'
import { NextRequest, NextResponse } from 'next/server'

/**
 * キャッシュを捨てる。公開側のページは revalidate = false (時間では作り直さない) なので、
 * レシピ・食材・タグ・カテゴリを書き換えたらここを呼ばないと反映されない。
 * scripts/ のレシピ投入スクリプトが最後に呼ぶ (scripts/lib/revalidate-site.ts)。
 *
 * 認証: `Authorization: Bearer <REVALIDATE_SECRET>`、または従来の `x-revalidate-secret` ヘッダー。
 * body:
 *   { "path": "/recipes/foo" }  … そのページだけ
 *   { "paths": ["/", "/tags"] } … 列挙したページだけ
 *   {} (または body なし)        … サイト全体 (レイアウトごと) とサイトマップ
 *
 * キャッシュは捨てるだけで、作り直しは次のアクセス時に行われる。
 */

export const dynamic = 'force-dynamic'

export async function POST(request: NextRequest) {
  const secret = process.env.REVALIDATE_SECRET
  const given =
    request.headers.get('authorization')?.replace(/^Bearer /, '') ??
    request.headers.get('x-revalidate-secret')
  if (!secret || given !== secret) {
    return NextResponse.json({ error: 'Invalid secret' }, { status: 401 })
  }

  const body = await request.json().catch(() => ({}))
  const paths: string[] = [
    ...(typeof body?.path === 'string' ? [body.path] : []),
    ...(Array.isArray(body?.paths) ? body.paths : []),
  ].filter((p: unknown): p is string => typeof p === 'string' && p.startsWith('/'))

  if (paths.length === 0) {
    revalidatePath('/', 'layout')
    revalidatePath('/sitemap.xml')
    return NextResponse.json({ revalidated: true, scope: 'all' })
  }

  for (const p of paths) revalidatePath(p)
  return NextResponse.json({ revalidated: true, paths })
}
