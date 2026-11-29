// Synthetic SSE fixtures; never production answers.
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
const expect = value => ({ toBe: other => assert.equal(value, other), toBeNull: () => assert.equal(value, null), toHaveLength: n => assert.equal(value.length, n), toBeGreaterThanOrEqual: n => assert.ok(value >= n), toThrow: () => assert.throws(value), rejects: { toThrow: async text => assert.rejects(value, text ? new RegExp(text) : undefined) } })
import { readChatStream, safeSourceUrl, apiBase, boundedHistory, retryDelay } from '../lib/chat-client.mjs'
const stream = (value, step = 1) => new ReadableStream({ start(c) { const bytes = new TextEncoder().encode(value); for (let i = 0; i < bytes.length; i += step) c.enqueue(bytes.slice(i, i + step)); c.close() } })
const final = 'event: final\r\ndata: {"answer":"café",\r\ndata: "sources":[]}\r\n\r\nevent: done\r\ndata: {}\r\n\r\n'
describe('chat protocol', () => {
  it('decodes split UTF-8, CRLF and multiline SSE data', async () => { expect((await readChatStream(stream(final), () => {})).answer).toBe('café') })
  for (const delimiter of ['\n', '\r\n', '\r']) {
    for (const step of [Infinity, 1]) {
      const fixture = final.replaceAll('\r\n', delimiter)
      it(`accepts a complete ${JSON.stringify(delimiter)} stream in ${step === 1 ? 'byte chunks' : 'one chunk'}`, async () => {
        assert.equal((await readChatStream(stream(fixture, step))).answer, 'café')
      })
      for (const ending of [delimiter, '']) {
        it(`rejects an incomplete ${JSON.stringify(delimiter)} event with ${JSON.stringify(ending)} ending in ${step} chunks`, async () => {
          const incomplete = fixture.slice(0, -2 * delimiter.length) + ending
          await assert.rejects(readChatStream(stream(incomplete, step)), /incomplete or invalid/)
        })
      }
    }
  }
  for (const value of ['event: final\ndata: {}\n\n', 'event: claim\ndata: {"text":"x"}\n\n', 'event: done\ndata: {}\n\n', 'event: final\ndata: nope\n\n', 'x'.repeat(66000)]) it('rejects malformed, oversized or truncated streams', async () => { await expect(readChatStream(stream(value, 512), () => {})).rejects.toThrow() })
  it('rejects a stream error after partial claims', async () => { await expect(readChatStream(stream('event: claim\ndata: {"text":"partial"}\n\nevent: error\ndata: {"error":"capacity"}\n\n'), () => {})).rejects.toThrow('capacity') })
  for (const cancellation of ['pending','rejected']) it(`surfaces a terminal SSE error even when cancellation is ${cancellation}`, async () => {
    let cancelled=false,timer
    const body=new ReadableStream({
      start(controller){controller.enqueue(new TextEncoder().encode('event: delta\ndata: {"text":"Partial"}\n\nevent: error\ndata: {"error":"capacity"}\n\n'))},
      cancel(){cancelled=true;return cancellation==='pending'?new Promise(()=>{}):Promise.reject(new Error('cleanup failed'))},
    })
    try {
      await assert.rejects(Promise.race([readChatStream(body),new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error('terminal error was hidden by cleanup')),250)})]),/capacity/)
      assert.equal(cancelled,true)
      assert.equal(body.locked,false)
    } finally {clearTimeout(timer)}
  })
  for (const cancellation of ['pending','rejected']) it(`returns a completed result when upstream cancellation is ${cancellation}`, async () => {
    let cancelled=false,timer
    const body=new ReadableStream({start(controller){controller.enqueue(new TextEncoder().encode(final))},cancel(){cancelled=true;return cancellation==='pending'?new Promise(()=>{}):Promise.reject(new Error('cleanup failed'))}})
    try {
      const result=await Promise.race([readChatStream(body),new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error('final result was hidden by cleanup')),250)})])
      assert.equal(result.answer,'café')
      assert.equal(cancelled,true)
      assert.equal(body.locked,false)
    } finally {clearTimeout(timer)}
  })
  it('restricts sources to public portfolio and published profile origins', () => { for (const url of ['javascript:alert(1)', 'data:text/html,x', '//tomvsaji.com', 'https://evil.test', 'https://tomvsaji.com@evil.test', 'https://tomvsaji.com:8443']) expect(safeSourceUrl(url)).toBeNull(); expect(safeSourceUrl('https://tomvsaji.com/about')).toBe('https://tomvsaji.com/about') })
  it('validates an HTTPS origin without path, credentials, query or fragment', () => { expect(apiBase()).toBe('https://chat.srv1619516.hstgr.cloud'); for (const url of ['http://example.com', 'https://a.test/api', 'https://u:p@a.test', 'https://a.test?x', '//a.test']) expect(() => apiBase(url)).toThrow() })
  it('sends only the last eight bounded successful messages', () => { const messages = Array.from({length: 12}, (_, i) => ({role: i % 2 ? 'assistant' : 'user', content: `${i}` + 'x'.repeat(900), sources: []})); const history = boundedHistory(messages); expect(history).toHaveLength(8); expect(history[0].content.startsWith('4')).toBe(true); expect(history.every(m => m.content.length === 800 && !m.sources)).toBe(true) })
  it('honors seconds and HTTP date Retry-After', () => { expect(retryDelay('12')).toBe(12); expect(retryDelay(new Date(Date.now() + 20000).toUTCString())).toBeGreaterThanOrEqual(19) })
})
describe('response usage metadata and current stream events', () => {
  const metrics = {model:'gpt-4.1-mini', elapsed_ms:124, model_calls:2, model_time_ms:100, search_calls:1, search_time_ms:12, prompt_tokens:40, completion_tokens:10, total_tokens:50, usage_complete:true, usage_source:'runtime', tokens_per_second:100}
  const fixture = payload => `event: final\ndata: ${JSON.stringify(payload)}\n\nevent: done\ndata: {}\n\n`
  it('retains only validated optional metrics from final and JSON results', async () => {
    const { normalizeChatResult } = await import('../lib/chat-client.mjs')
    const payload = {answer:'Answer', sources:[], metrics:{...metrics, secret:'do-not-render', url:'https://evil.test'}}
    assert.deepEqual((await readChatStream(stream(fixture(payload)))).metrics, metrics)
    assert.deepEqual(normalizeChatResult(payload).metrics, metrics)
    assert.equal(normalizeChatResult({answer:'Old answer', sources:[]}).metrics, null)
  })
  it('drops malformed or oversized metrics without losing the answer and never estimates incomplete usage', async () => {
    for (const bad of [null, [], 'raw', {...metrics,elapsed_ms:-1}, {...metrics,model_calls:1.5}, {...metrics,total_tokens:-2}, {...metrics,usage_complete:'yes'}, {...metrics,model:'https://secret.test/key'}, {...metrics,model:'sk-private-secret'}, {...metrics,extra:'x'.repeat(5000)}, {...metrics,model_time_ms:Infinity}]) {
      const { normalizeChatResult } = await import('../lib/chat-client.mjs')
      const result = normalizeChatResult({answer:'Answer',sources:[],metrics:bad})
      assert.equal(result.answer,'Answer'); assert.equal(result.metrics,null)
    }
    const result = await readChatStream(stream(fixture({answer:'Answer',sources:[],metrics:{...metrics,usage_complete:false,usage_source:'unavailable',prompt_tokens:null,completion_tokens:null,total_tokens:null,tokens_per_second:null}})))
    assert.equal(result.metrics.total_tokens,null); assert.equal(result.metrics.elapsed_ms,124)
  })
  it('supports delta and legacy claim events while preserving authoritative final content', async () => {
    const events = []
    const result = await readChatStream(stream('event: delta\ndata: {"text":"Partial **"}\n\nevent: claim\ndata: {"text":"legacy"}\n\n' + fixture({answer:'Final answer',sources:[]})), (kind,payload) => {if (['delta','claim'].includes(kind)) events.push(payload.text)})
    assert.deepEqual(events,['Partial **','legacy']); assert.equal(result.answer,'Final answer')
    for (const text of [42, null, 'x'.repeat(24001)]) await assert.rejects(readChatStream(stream(`event: delta\ndata: ${JSON.stringify({text})}\n\n` + fixture({answer:'Final',sources:[]}))), /incomplete or invalid/)
  })
  it('validates resets and keeps cumulative text limits across repairs', async () => {
    const events=[]
    const result=await readChatStream(stream('event: delta\ndata: {"text":"Partial"}\n\nevent: reset\ndata: {}\n\n'+fixture({answer:'Corrected',sources:[]})), (kind,payload)=>events.push([kind,payload]))
    assert.equal(result.answer,'Corrected')
    assert.ok(events.some(([kind])=>kind==='reset'))
    await assert.rejects(readChatStream(stream('event: reset\ndata: {"text":"untrusted"}\n\n'+fixture({answer:'Final',sources:[]}))), /incomplete or invalid/)
    const delta='event: delta\ndata: '+JSON.stringify({text:'x'.repeat(13000)})+'\n\n'
    await assert.rejects(readChatStream(stream(delta+'event: reset\ndata: {}\n\n'+delta+fixture({answer:'Final',sources:[]}))), /incomplete or invalid/)
  })
  it('keeps prompt cache telemetry separate from answer caching and unavailable metadata', async () => {
    const {normalizeMetrics}=await import('../lib/chat-client.mjs')
    const cache={prompt_cache_complete:true,cached_prompt_tokens:30,cache_prompt_tokens:40,prompt_cache_reuse_ratio:0.75}
    assert.deepEqual(normalizeMetrics({...metrics,...cache}),{...metrics,...cache})
    assert.equal(normalizeMetrics({...metrics,...cache,cached_prompt_tokens:0}).prompt_cache_reuse_ratio,0)
    for(const bad of [null,-1,41,true]) {
      const normalized=normalizeMetrics({...metrics,...cache,cached_prompt_tokens:bad})
      assert.equal(normalized.prompt_cache_complete,false)
      assert.equal(normalized.cached_prompt_tokens,null)
    }
    assert.equal(normalizeMetrics({...metrics,...cache,prompt_cache_complete:false}).cached_prompt_tokens,null)
  })
})
it('accepts short public runtime model tags but drops URLs, credentials, and oversized metadata strings', async () => {
  const { normalizeMetrics } = await import('../lib/chat-client.mjs')
  const metrics = {model:'qwen2.5:3b',elapsed_ms:5,model_calls:1,model_time_ms:4,search_calls:0,search_time_ms:0,prompt_tokens:null,completion_tokens:null,total_tokens:null,usage_complete:false,usage_source:'unavailable',tokens_per_second:null}
  assert.equal(normalizeMetrics(metrics)?.model,'qwen2.5:3b')
  for (const model of ['https://tomvsaji.com/private','gpt-4:password@secret','sk-private-secret','x'.repeat(100)]) assert.equal(normalizeMetrics({...metrics,model}),null)
})
it('bounds untrusted source metadata without coercing objects into display strings or URLs', async () => {
  const { normalizeChatResult } = await import('../lib/chat-client.mjs')
  const source = {number:{toString:'invalid'},title:{secret:'no'},heading:'h'.repeat(300),url:'https://tomvsaji.com/' + 'x'.repeat(3000)}
  const result = normalizeChatResult({answer:'Safe answer',sources:[source]})
  assert.deepEqual(result.sources,[{number:'',title:'Source',heading:'h'.repeat(240),url:null}])
})

it('accepts the deployed LiquidAI model name without accepting arbitrary repository paths', async () => {
  const {normalizeMetrics} = await import('../lib/chat-client.mjs')
  const stats={model:'LiquidAI/LFM3-1.7B',elapsed_ms:100,model_calls:2,model_time_ms:90,search_calls:1,search_time_ms:5,prompt_tokens:10,completion_tokens:6,total_tokens:16,usage_complete:true,usage_source:'runtime',tokens_per_second:66.667}
  assert.deepEqual(normalizeMetrics(stats),stats)
  expect(normalizeMetrics({...stats,model:'private/secret-model'})).toBe(null)
  expect(normalizeMetrics({...stats,model:'LiquidAI/https://secret.test'})).toBe(null)
})
