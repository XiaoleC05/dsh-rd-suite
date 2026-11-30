/**
 * 输出风格门禁：去代码、词表命中、分数与两档动作。
 */
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'

import {
  appendStyleRecord,
  checkStyle,
  DEFAULT_MIN_SCORE,
  rewriteInstruction,
  splitSentences,
  stripCode,
} from '../lib/style-gate.js'

test('stripCode 去掉围栏与行内代码', () => {
  assert.equal(stripCode('前 `code` 中\n```\nx\n```\n后').includes('code'), false)
  assert.equal(stripCode('正文留在原地'), '正文留在原地')
})

test('splitSentences 按中文标点切句', () => {
  assert.deepEqual(splitSentences('先做这个。再做那个！最后一个？'), ['先做这个', '再做那个', '最后一个'])
})

test('套话命中会扣分，干净的短句不扣', () => {
  const dirty = checkStyle({ text: '我们要赋能业务，形成闭环，打造一站式体验。' })
  assert.ok(dirty.hits.length >= 3, `命中 ${dirty.hits.join('、')}`)
  assert.ok(dirty.score < DEFAULT_MIN_SCORE, `分数 ${dirty.score}`)
  assert.equal(dirty.passed, false)

  const clean = checkStyle({ text: '先跑测试。再改代码。最后看日志。结果贴在第 3 行。' })
  assert.equal(clean.hits.length, 0)
  assert.equal(clean.passed, true)
})

test('代码块里的禁词不算文风问题', () => {
  const result = checkStyle({ text: '看这段：\n```\n// 赋能\nconst 闭环 = 1\n```\n结论是改一行就够。' })
  assert.equal(result.hits.length, 0)
  assert.equal(result.passed, true)
})

test('句式单一（CV 低）会再扣 10 分', () => {
  const flat = '这里有一句长度相同的句子啊。这里有一句长度相同的句子啊。这里有一句长度相同的句子啊。这里有一句长度相同的句子啊。这里有一句长度相同的句子啊。'
  const result = checkStyle({ text: flat })
  assert.ok(result.cv < 0.25)
  assert.ok(result.score <= 90)
})

test('改写指令点名命中词，且不含正文', () => {
  const line = rewriteInstruction({ hits: ['赋能', '闭环'], score: 60 })
  assert.match(line, /赋能、闭环/u)
  assert.match(line, /60 分/u)
  assert.ok(line.length < 120)
})

test('记录只写命中与分数，不写正文', () => {
  const dir = mkdtempSync(join(tmpdir(), 'rd-style-'))
  const file = join(dir, 'style-log.jsonl')
  assert.equal(appendStyleRecord(file, { score: 72, hits: ['闭环'] }), true)
  const line = readFileSync(file, 'utf8').trim()
  assert.equal(JSON.parse(line).score, 72)
  assert.equal(line.includes('正文'), false)
  rmSync(dir, { recursive: true, force: true })
})
