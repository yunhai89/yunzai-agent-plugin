/**
 * 搜索统一抽象 —— 所有 provider 实现同一接口，返回同一结果类型。
 *
 * SearchResult: { provider, query, results: [{title,url,content,score?}], answer?, citations?, raw? }
 * SearchProvider: { name, available(), async search(query, opts) → SearchResult, async extract?(urls, opts) }
 */

function truncate(s, n) {
  s = String(s ?? '')
  return s.length > n ? `${s.slice(0, n)}...` : s
}

/**
 * 统一格式化为 Agent 可消费的简洁文本。
 * 兼容两种形态：
 *  - 单查询：{ answer, results:[{title,url,content,score?}], citations? }
 *  - 多查询合并（searchMany）：{ answers:[{query,answer}], results:[{...,source,query,published?}], failures:[{query,error}], sources }
 * 每条结果在可用时带「来源/时间」元信息，便于模型判断来源是否独立、信息是否过时（交叉验证的前提）。
 */
export function formatResults(result, { maxResults = 10, maxContent = 500 } = {}) {
  if (!result) return '(无搜索结果)'
  const parts = []
  if (result.note) parts.push(`ℹ️ ${result.note}`)
  const answers = Array.isArray(result.answers) ? result.answers : (result.answer ? [{ query: result.query, answer: result.answer }] : [])
  for (const a of answers) {
    if (a?.answer) parts.push(`💡 ${Array.isArray(result.answers) && a.query ? `[${a.query}] ` : ''}${a.answer}`)
  }
  // 多源搜索状态：让模型看见每个源是否成功/质量如何，作为“换源重搜”的依据。
  if (Array.isArray(result.providers) && (result.providers.length > 1 || result.providers.some((p) => p && p.ok === false))) {
    const status = result.providers.map((p) => {
      if (!p) return ''
      if (p.ok) return `${p.name}:${p.count ?? 0}条${p.quality != null ? `(质量${p.quality}${p.poor ? '·差' : ''})` : ''}`
      return `${p.name}:失败${p.error ? `(${p.error})` : ''}${p.cooldownReason ? `[冷却:${p.cooldownReason}]` : ''}`
    }).filter(Boolean).join(' | ')
    if (status) parts.push(`🔁 搜索源：${status}`)
  }
  if (Array.isArray(result.qualityByQuery) && result.qualityByQuery.length > 1) {
    const qs = result.qualityByQuery.map((x) => `「${String(x.query || '').slice(0, 24)}」${x.quality}`).join(' · ')
    parts.push(`📊 分查询质量：${qs}`)
  }
  if (Array.isArray(result.low_quality_sources) && result.low_quality_sources.length) {
    parts.push(`⚠️ 已排除低质量源：${result.low_quality_sources.join(', ')}；结论以其余来源为主。`)
  }
  const qualityInfo = result.qualityInfo
  const lowQuality = result.quality != null && (Number(result.quality) < 45 || qualityInfo?.poor === true)
  if (lowQuality) {
    const reason = qualityInfo?.reason ? `：${qualityInfo.reason}` : ''
    parts.push(`⚠️ 结果质量偏低（${result.quality}${reason}），可换 engine 或 engines 重搜，不要直接据此下结论。`)
  }
  if (result.results?.length) {
    const items = result.results.slice(0, maxResults).map((r, i) => {
      const meta = [
        r.source ? `来源: ${r.source}` : '',
        (r.published || r.date) ? `时间: ${r.published || r.date}` : '',
        r.score != null ? `score: ${Number(r.score).toFixed(2)}` : '',
      ].filter(Boolean).join(' · ')
      return `[${i + 1}] ${r.title || '(无标题)'}${meta ? ` (${meta})` : ''}\n    ${r.url}\n    ${truncate(r.content, maxContent)}`
    })
    parts.push(items.join('\n\n'))
  }
  if (result.citations?.length) parts.push(`📎 引用：${result.citations.slice(0, 5).join(' ')}`)
  // 多查询合并时：部分查询失败必须显式提示覆盖缺口（否则模型可能把"只查到一边"当成"只有一边"）
  if (result.failures?.length) {
    parts.push(`⚠️ 部分查询未成功，结论需考虑覆盖缺口：${result.failures.map((f) => `「${f.query}」${f.error}`).join('；')}`)
  }
  const hasProviderFailure = Array.isArray(result.providers) && result.providers.some((p) => p && p.ok === false)
  if (Array.isArray(result.available_engines) && result.available_engines.length && (result.failures?.length || hasProviderFailure || lowQuality || result.low_quality_sources?.length)) {
    parts.push(`可用搜索源：${result.available_engines.slice(0, 12).join(', ')}（结果不理想可换 engine/engines 重试）`)
  }
  if (parts.length) return parts.join('\n\n')
  // 所有源都返回空：给出可执行提示，避免模型直接断言"搜不到/没有相关信息"而放弃
  const sources = result.sources?.length ? result.sources.join('/') : result.provider
  return `(无搜索结果${sources ? `：${sources} 等搜索源均未返回内容` : ''}。可换更短的关键词重试；搜索接口不可用不等于不能联网——改用 web_crawl / web_extract 直接抓权威站点或搜索结果页，国创/中国内容优先国内源：米游社 miyoushe_search、B站 bilibili、web_crawl 抓 wiki.biligame.com/萌娘百科；动态页再用浏览器自动化（tool_search 搜“浏览器 打开网页”激活 stagehand__goto），或如实告知用户搜索暂时不可用)`
}

/** 格式化提取结果 */
export function formatExtract(res) {
  const ok = (res.results || []).map((r) => `${r.url}:\n${truncate(r.raw_content || r.content || '', 2000)}`)
  const failed = (res.failed || []).map((f) => `❌ ${f.url || f}`)
  const parts = [...ok]
  if (failed.length) parts.push(`提取失败的 URL：\n${failed.join('\n')}`)
  return parts.join('\n\n---\n\n') || '(无内容)'
}
