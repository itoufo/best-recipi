/**
 * レシピを書き込んだあとに、公開サイトのキャッシュを捨てさせる。
 *
 * 公開側のページは revalidate = false (時間では作り直さない) なので、
 * DB を書き換えるスクリプトは最後にこれを呼ぶ。失敗してもスクリプト自体は失敗にしない
 * (DB への書き込みは済んでいるため)。そのときは表示された curl を手で打つ。
 *
 * 必要な環境変数 (.env.local など):
 *   REVALIDATE_SECRET    Vercel の REVALIDATE_SECRET と同じ値
 *   REVALIDATE_SITE_URL  省略時は https://bestrecipe.jp
 */
export async function revalidateSite(
  env: Record<string, string | undefined> = process.env,
): Promise<void> {
  const base = (env.REVALIDATE_SITE_URL || 'https://bestrecipe.jp').replace(/\/$/, '')
  const url = `${base}/api/revalidate`
  const secret = env.REVALIDATE_SECRET
  const manual = `curl -X POST ${url} -H "Authorization: Bearer $REVALIDATE_SECRET"`

  if (!secret) {
    console.warn(`\n⚠ REVALIDATE_SECRET が無いのでサイトのキャッシュを捨てていません。手で実行してください:\n  ${manual}`)
    return
  }

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { Authorization: `Bearer ${secret}`, 'Content-Type': 'application/json' },
      body: '{}',
    })
    if (!res.ok) throw new Error(`${res.status} ${res.statusText}`)
    console.log(`\n♻ サイトのキャッシュを捨てました (${url})`)
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    console.warn(`\n⚠ キャッシュを捨てられませんでした (${message})。手で実行してください:\n  ${manual}`)
  }
}
