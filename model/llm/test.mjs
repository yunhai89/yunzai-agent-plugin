/**
 * 离线自检 —— LLM 能力探测与 embedding。运行：node model/llm/test.mjs
 * （原 LLM facade / CircuitBreaker / ProviderPool 已删除——生产链路从未接入，
 *   实际容灾 = transport-base 单请求重试 + Agent __tries fallback，见 model/agent/Agent.js。）
 */
import { detectCapabilities } from './capabilities.js'
import { capsFromModelItem, primeModelCaps, getApiCaps, clearApiCaps, learnThinkingCapability, getLearnedThinking, clearLearnedThinking } from './caps-source.js'
import { embed } from './embed.js'

let passed = 0
let failed = 0
function ok(c, m) {
  if (c) {
    passed++
    console.log('  ✓', m)
  } else {
    failed++
    console.error('  ✗ FAIL', m)
  }
}
function eq(a, b, m) {
  const same = JSON.stringify(a) === JSON.stringify(b)
  ok(same, `${m}${same ? '' : `  (got ${JSON.stringify(a)})`}`)
}
async function test(name, fn) {
  console.log(`\n[${name}]`)
  try {
    await fn()
  } catch (e) {
    failed++
    console.error('  ✗ THROW', e?.message || e)
    console.error(e?.stack)
  }
}

// ---------- 1. 能力注册表 ----------
await test('capabilities：分层判定', async () => {
  eq(detectCapabilities({ protocol: 'openai', model: 'gpt-4o' }).vision, true, 'gpt-4o vision')
  eq(detectCapabilities({ protocol: 'openai', model: 'gpt-4o' }).source, 'registry', 'source=registry')
  eq(detectCapabilities({ protocol: 'anthropic', model: 'claude-sonnet-4-5' }).thinking, true, 'claude thinking')
  // GPT-5 系：推理模型（reasoning_effort）；-chat 变体不判 thinking（否则思考自动决策被静默跳过，见 v1.26.41）
  eq(detectCapabilities({ protocol: 'openai', model: 'gpt-5.5' }).thinking, true, 'gpt-5 thinking')
  eq(detectCapabilities({ protocol: 'openai', model: 'gpt-5.6-luna' }).thinking, true, 'gpt-5.6-luna thinking')
  eq(detectCapabilities({ protocol: 'openai', model: 'gpt-5.6-luna' }).vision, true, 'gpt-5.6-luna vision')
  eq(detectCapabilities({ protocol: 'openai', model: 'gpt-5-chat-latest' }).thinking, false, 'gpt-5 -chat 变体不判 thinking')
  eq(detectCapabilities({ protocol: 'openai', model: 'gpt-5-chat-latest' }).tools, true, 'gpt-5 -chat 变体仍走 gpt-5 规则（tools）')
  eq(detectCapabilities({ protocol: 'anthropic', model: 'claude-sonnet-4-5' }).caching, true, 'claude caching')
  eq(detectCapabilities({ protocol: 'openai', model: 'deepseek-reasoner' }).thinking, true, 'deepseek-reasoner thinking')
  eq(detectCapabilities({ protocol: 'openai', model: 'deepseek-v4.1-flash' }).vision, true, 'deepseek-v4.1-flash vision（视觉理解版）')
  eq(detectCapabilities({ protocol: 'openai', model: 'deepseek-v4-pro' }).vision, false, 'deepseek-v4-pro 纯文本')
  eq(detectCapabilities({ protocol: 'openai', model: 'deepseek/deepseek-v4-flash-vision-exp' }).vision, true, 'deepseek-v4-flash-vision 视觉实验版')
  eq(detectCapabilities({ protocol: 'openai', model: 'deepseek/deepseek-v4-flash' }).vision, false, 'deepseek-v4-flash 普通版纯文本')
  eq(detectCapabilities({ protocol: 'openai', model: 'gpt-6-luna' }).vision, true, 'gpt-6 vision')
  eq(detectCapabilities({ protocol: 'openai', model: 'openai/gpt-6.1-sol' }).vision, true, '带厂商前缀的 GPT-6 vision')
  eq(detectCapabilities({ protocol: 'openai', model: 'google/gemini-4-argon' }).vision, true, '带厂商前缀的 Gemini 4 vision')
  eq(detectCapabilities({ protocol: 'openai', model: 'gemini-embedding-2' }).vision, false, 'Gemini embedding 不误标 vision')
  eq(detectCapabilities({ protocol: 'openai', model: 'claude-fable-5-2' }).vision, true, 'Claude Fable vision')
  eq(detectCapabilities({ protocol: 'openai', model: 'doubao-seed-2.1' }).vision, true, '豆包 Seed vision')
  eq(detectCapabilities({ protocol: 'openai', model: 'doubao-pro-32k' }).vision, false, '豆包纯文本 pro 不误标')
  eq(detectCapabilities({ protocol: 'openai', model: 'gemini-4-argon' }).vision, true, 'gemini-4 vision')
  eq(detectCapabilities({ protocol: 'openai', model: 'MiniMaxAI/MiniMax-M3' }).vision, true, 'MiniMax M3 大小写 ID vision')
  eq(detectCapabilities({ protocol: 'openai', model: 'minimax-m4' }).video, true, 'MiniMax M4 video')
  eq(detectCapabilities({ protocol: 'openai', model: 'zai-org/GLM-5.4' }).vision, true, 'GLM-5.4 大小写 ID vision')
  eq(detectCapabilities({ protocol: 'openai', model: 'zai-org/GLM-5.3' }).vision, false, 'GLM-5.3 纯文本不误标')
  eq(detectCapabilities({ protocol: 'openai', model: 'Qwen/Qwen3.8-Omni-Flash' }).audio, true, 'Qwen3.8 Omni audio')
  eq(detectCapabilities({ protocol: 'openai', model: 'Qwen/Qwen3.7-Max' }).vision, false, 'Qwen3.7 Max 纯文本不误标')
  eq(detectCapabilities({ protocol: 'openai', model: 'Qwen/Qwen3.8-2.4T-A95B' }).vision, false, 'Qwen3.8 2.4T 纯文本不误标')
  eq(detectCapabilities({ protocol: 'openai', model: 'xai/grok-4.7' }).vision, true, 'Grok 4.7 vision')
  eq(detectCapabilities({ protocol: 'openai', model: 'tencent/hy4' }).vision, true, '混元 Hy4 vision')
  eq(detectCapabilities({ protocol: 'openai', model: 'tencent/hy4-preview' }).vision, false, 'Hy4 preview 纯文本')
  eq(detectCapabilities({ protocol: 'openai', model: 'stepfun/Step-5' }).vision, true, 'Step 5 vision')
  eq(detectCapabilities({ protocol: 'openai', model: 'meta/muse-spark-1.3' }).vision, true, 'Muse Spark vision')
  eq(detectCapabilities({ protocol: 'openai', model: 'meta/muse-wonder-1.0' }).audio, true, 'Muse Wonder audio')
  eq(detectCapabilities({ protocol: 'openai', model: 'thinkingmachines/inkling' }).vision, true, 'Inkling vision')
  eq(detectCapabilities({ protocol: 'openai', model: 'thinkingmachines/inkling-2-mini' }).vision, true, 'Inkling 2 vision')
  eq(detectCapabilities({ protocol: 'openai', model: 'mistral/mistral-large-4' }).vision, true, 'Mistral Large 4 vision')
  eq(detectCapabilities({ protocol: 'openai', model: 'sakana/fugu-ultra' }).vision, true, 'Fugu Ultra vision')
  eq(detectCapabilities({ protocol: 'openai', model: 'qwen/qwen3-vl-30b-a3b-instruct' }).vision, true, 'Qwen3-VL vision')
  eq(detectCapabilities({ protocol: 'openai', model: 'mistralai/pixtral-large-2502' }).vision, true, 'Pixtral vision')
  eq(detectCapabilities({ protocol: 'openai', model: 'meta-llama/llama-4-maverick' }).vision, true, 'Llama 4 vision')
  eq(detectCapabilities({ protocol: 'openai', model: 'google/gemma-3-27b-it' }).vision, true, 'Gemma 3 27B vision')
  eq(detectCapabilities({ protocol: 'openai', model: 'google/gemma-3-1b-it' }).vision, false, 'Gemma 3 1B 纯文本不误标')
  eq(detectCapabilities({ protocol: 'openai', model: 'nvidia/nemotron-3-nano-omni-30b-a3b-reasoning' }).audio, true, 'Nemotron Omni audio')
  eq(detectCapabilities({ protocol: 'openai', model: 'nvidia/nemotron-3.5-super-vl' }).vision, true, 'Nemotron VL vision')
  eq(detectCapabilities({ protocol: 'openai', model: 'mimo-v2.5-pro' }).thinking, true, 'mimo thinking')
  eq(detectCapabilities({ protocol: 'openai', model: 'mimo-v2.6-pro' }).vision, true, 'mimo-v2.6-pro vision')
  eq(detectCapabilities({ protocol: 'openai', model: 'mimo-v2.6-pro' }).video, true, 'mimo-v2.6-pro video')
  eq(detectCapabilities({ protocol: 'openai', model: 'mimo-v2.6-flash' }).audio, true, 'mimo-v2.6-flash audio')
  eq(detectCapabilities({ protocol: 'openai', model: 'mimo-v2.5-asr' }).tools, false, 'mimo asr 非对话模型 tools=false')
  eq(detectCapabilities({ protocol: 'openai', model: 'qwen-vl-max' }).vision, true, 'qwen-vl vision')
  // 协议默认：未知模型 openai 仍有 tools
  eq(detectCapabilities({ protocol: 'openai', model: 'totally-unknown' }).tools, true, '未知模型 protocol default tools')
  eq(detectCapabilities({ protocol: 'openai', model: 'totally-unknown' }).source, 'default', 'source=default')
  // 思考能力：明写 false 的才算「知道」；泛化家族规则未表态 → 乐观假定 true（thinkingAssumed 标注）
  eq(detectCapabilities({ protocol: 'openai', model: 'gpt-4o' }).thinking, false, 'gpt-4o 明确声明不支持思考')
  eq(detectCapabilities({ protocol: 'openai', model: 'gpt-4o' }).thinkingAssumed, undefined, '明确声明无假定标记')
  eq(detectCapabilities({ protocol: 'openai', model: 'deepseek-v5.0-experimental' }).thinking, true, '新型号（泛化规则未表态）→ 乐观 thinking')
  eq(detectCapabilities({ protocol: 'openai', model: 'deepseek-v5.0-experimental' }).thinkingAssumed, true, 'thinkingAssumed=true')
  eq(detectCapabilities({ protocol: 'openai', model: 'totally-unknown-2027' }).thinking, true, '完全未知模型 → 乐观 thinking')
  // 配置覆盖最高
  eq(detectCapabilities({ protocol: 'openai', model: 'gpt-4o', caps: { vision: false } }).vision, false, 'config 覆盖 vision=false')
  eq(detectCapabilities({ protocol: 'openai', model: 'gpt-4o', caps: { vision: false } }).source, 'config', 'source=config')
})

// ---------- 1b. 运行时学习：思考能力自动纠正 ----------
await test('caps-source：思考能力学习层（乐观假定 → 厂商拒绝纠正 → 可清除）', async () => {
  clearLearnedThinking()
  eq(getLearnedThinking('learn-model'), undefined, '初始无记录')
  eq(detectCapabilities({ protocol: 'openai', model: 'learn-model' }).thinking, true, '未表态 → 乐观 true')

  learnThinkingCapability('learn-model', false)
  eq(getLearnedThinking('learn-model'), false, '拒绝后记录 false')
  const d = detectCapabilities({ protocol: 'openai', model: 'learn-model' })
  eq(d.thinking, false, '学习层纠正为 false')
  eq(d.source, 'learned', 'source=learned')
  eq(d.thinkingAssumed, undefined, '学习记录不是假定')

  // 学习层高于注册表（厂商真实拒绝 > 名单声明），低于配置覆盖
  learnThinkingCapability('mimo-v2.5-pro', false)
  eq(detectCapabilities({ protocol: 'openai', model: 'mimo-v2.5-pro' }).thinking, false, '学习层覆盖注册表声明')
  eq(detectCapabilities({ protocol: 'openai', model: 'mimo-v2.5-pro', caps: { thinking: true } }).thinking, true, 'config 覆盖 > 学习层')

  // 官方数据（api 层）声明 thinking=true 时不算假定
  clearApiCaps(); clearLearnedThinking()
  const item = { id: 'omni-reasoner', architecture: { input_modalities: ['text'], supported_parameters: ['reasoning'] } }
  const fakeFetch = async () => ({ ok: true, status: 200, async json() { return { data: [item] } } })
  await primeModelCaps({ baseURL: 'https://x/v1', apiKey: 'k', models: ['omni-reasoner'], fetchImpl: fakeFetch })
  eq(detectCapabilities({ protocol: 'openai', model: 'omni-reasoner' }).thinkingAssumed, undefined, 'api 数据声明后无假定')

  clearLearnedThinking(); clearApiCaps()
  eq(detectCapabilities({ protocol: 'openai', model: 'mimo-v2.5-pro' }).thinking, true, '清除学习后回到注册表声明')
  eq(detectCapabilities({ protocol: 'openai', model: 'learn-model' }).thinking, true, '清除学习后回到乐观假定')
})

// ---------- 2. 官方能力数据源 ----------
await test('caps-source：解析 OpenRouter 模态 + prime 后叠加', async () => {
  const item = { id: 'some-omni-model', architecture: { input_modalities: ['text', 'image', 'video', 'audio'], supported_parameters: ['tools', 'reasoning'] } }
  const caps = capsFromModelItem(item)
  eq(caps, { vision: true, audio: true, video: true, tools: true, thinking: true }, 'OpenRouter 模态 → caps')
  eq(capsFromModelItem({ id: 'x', object: 'model' }), null, '无模态字段 → null')
  eq(capsFromModelItem({ id: 'y', capabilities: { vision: true, function_calling: true } }), { vision: true, tools: true }, 'capabilities 对象')
  // OpenCode /models 的形状：modalities.input 是 MIME 列表，不是 ['image'] 这种抽象模态。
  eq(capsFromModelItem({
    id: 'deepseek-v4.1-flash',
    modalities: { input: ['text', 'image/jpeg', 'image/png', 'image/gif', 'image/webp'], output: ['text'] },
    capabilities: { tools: { supported: true }, reasoning: { supported: true, effort: ['low', 'high', 'max'] } },
  }), { vision: true, tools: true, thinking: true }, 'OpenCode modalities.input MIME → caps')
  eq(capsFromModelItem({
    id: 'mime-omni',
    modalities: { input: ['text', 'image/jpeg', 'audio/wav', 'video/mp4', 'application/pdf'], output: ['text'] },
  }), { vision: true, audio: true, video: true, file: true }, 'MIME 列表 → image/audio/video/file')
  eq(capsFromModelItem({
    id: 'anthropic-caps',
    capabilities: { image_input: {}, pdf_input: {}, tools: { supported: true }, thinking: { supported: true } },
  }), { vision: true, file: true, tools: true, thinking: true }, 'Anthropic image_input/pdf_input 对象 → caps')
  eq(capsFromModelItem({ id: 'old-openrouter', architecture: { modality: 'text+image->text' } }), { vision: true }, '旧版 architecture.modality 字符串')
  eq(capsFromModelItem({ id: 'nested-input', input_modalities: { input: ['text', 'image/webp'] } }), { vision: true }, 'input_modalities.input 嵌套')
  eq(capsFromModelItem({ id: 'top-level', vision: true, supports_pdf_input: true }), { vision: true, file: true }, '顶层 vision / supports_pdf_input')
  eq(capsFromModelItem({ id: 'cap-input', capabilities: { input: ['text', 'image/png'] } }), { vision: true }, 'capabilities.input 数组')
  eq(capsFromModelItem({ id: 'cap-false', capabilities: { tools: { supported: false }, reasoning: { supported: false }, vision: { supported: true } } }), { vision: true }, 'capabilities.supported=false 不误标')

  clearApiCaps()
  const fakeFetch = async () => ({ ok: true, status: 200, async json() { return { data: [item] } } })
  await primeModelCaps({ baseURL: 'https://x/v1', apiKey: 'k', models: ['some-omni-model'], fetchImpl: fakeFetch })
  eq(getApiCaps('some-omni-model').video, true, 'prime 后缓存命中')
  // detectCapabilities 叠加官方层（未知模型本无 vision，来自 api 数据）
  const d = detectCapabilities({ protocol: 'openai', model: 'some-omni-model' })
  eq(d.vision, true, 'api 层 vision')
  eq(d.video, true, 'api 层 video')
  eq(d.source, 'api', 'source=api')
  clearApiCaps()
  eq(getApiCaps('some-omni-model'), null, 'clear 后失效')

  // OpenCode：/models 返回 modalities.input MIME 列表，prime 后主模型应直接判为可看图
  clearApiCaps()
  const ocItem = { id: 'oc-vision-model', modalities: { input: ['text', 'image/jpeg', 'image/png'], output: ['text'] } }
  const ocFetch = async () => ({ ok: true, status: 200, async json() { return { data: [ocItem] } } })
  await primeModelCaps({ baseURL: 'https://opencode.ai/zen/go/v1', apiKey: 'k', models: ['oc-vision-model'], fetchImpl: ocFetch })
  eq(getApiCaps('oc-vision-model')?.vision, true, 'OpenCode MIME 列表 prime 后 vision=true')
  eq(detectCapabilities({ protocol: 'openai', model: 'oc-vision-model' }).vision, true, 'OpenCode 模型可原生看图')
  clearApiCaps()

  // canonical_id / 大小写：用户配置可能填 canonical id，而 /models 主 id 更短；两者都要能查到
  clearApiCaps()
  const canonicalItem = {
    id: 'deepseek-v4.1-flash',
    canonical_id: 'deepseek/deepseek-v4.1-flash-1017',
    modalities: { input: ['text', 'image/png'], output: ['text'] },
  }
  await primeModelCaps({
    baseURL: 'https://mock/v1', apiKey: 'k', models: ['DeepSeek/deepseek-v4.1-flash-1017'],
    fetchImpl: async () => ({ ok: true, status: 200, async json() { return { data: [canonicalItem] } } }),
  })
  eq(getApiCaps('deepseek/deepseek-v4.1-flash-1017')?.vision, true, 'canonical_id 命中')
  eq(getApiCaps('DeepSeek-V4.1-Flash')?.vision, true, '缓存 key 大小写不敏感')
  clearApiCaps()

  // Anthropic 兼容端点：MiMo 的认证头是 api-key，不能沿用 x-api-key
  let seenHeaders = null
  await primeModelCaps({
    protocol: 'anthropic', preset: 'mimo', baseURL: 'https://mock-anthropic', apiKey: 'mimo-key',
    models: ['mimo-test'], fetchImpl: async (url, opts) => {
      seenHeaders = opts.headers
      return { ok: true, status: 200, async json() { return { data: [{ id: 'mimo-test' }] } } }
    },
  })
  eq(seenHeaders?.['api-key'], 'mimo-key', 'MiMo Anthropic 使用 api-key 认证头')
  eq(seenHeaders?.['x-api-key'], undefined, 'MiMo Anthropic 不发送 x-api-key')
})

// ---------- 3. embed ----------
await test('embed：按 index 排序 + 形状保持', async () => {
  const fetcher = async (url, opts) => ({
    ok: true,
    status: 200,
    async json() {
      return { data: [{ index: 1, embedding: [0.2, 0.2] }, { index: 0, embedding: [0.1, 0.1] }] }
    },
  })
  const client = { baseURL: 'https://x/v1', apiKey: 'k', fetcher }
  const vec = await embed('hello', { client, fetcher })
  eq(vec, [0.1, 0.1], '单串 → index0 向量')
  const arr = await embed(['a', 'b'], { client, fetcher })
  eq(arr, [[0.1, 0.1], [0.2, 0.2]], '数组 → 排序后的向量数组')

  // 校验请求体
  let sentBody = null
  const f2 = async (url, opts) => { sentBody = JSON.parse(opts.body); return { ok: true, status: 200, async json() { return { data: [{ index: 0, embedding: [1] }] } } } }
  await embed('x', { client, fetcher: f2, model: 'text-embedding-3-large' })
  eq(sentBody.model, 'text-embedding-3-large', 'model 透传')
  eq(sentBody.input, ['x'], 'input 数组')
})

// ---------- 总结 ----------
console.log(`\n========================================`)
console.log(`通过 ${passed}，失败 ${failed}`)
console.log(`========================================`)
if (failed > 0) process.exitCode = 1
