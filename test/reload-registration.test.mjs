/**
 * 热重载注册回归：根插件装配不得改写宿主的 tools.register。
 *
 * 宿主服务由多个插件共享，包装器必须只作用于本插件提交的工具定义。
 */
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, test } from 'node:test'

import { apply } from '../index.js'
import { resetToolTiming, summarizeToolTiming } from '../lib/tool-timing.js'

const dirs = []
after(() => {
  resetToolTiming()
  for (const directory of dirs) rmSync(directory, { recursive: true, force: true })
})

/** 建一个足够根插件装配的假上下文，记录注册到的工具。 */
function fixtureContext(registered) {
  const service = {
    register(definition) {
      registered.push(definition)
      return () => {}
    },
  }
  const original = service.register
  const ctx = {
    get tools() {
      return service
    },
    systemPrompt: { section: () => () => {} },
    webServer: { register: () => () => {} },
    effect: (fn) => fn(),
    workingDirectory: { get: () => undefined },
    subprocess: {},
  }
  return { ctx, service, original }
}

test('根插件装配不覆盖 tools.register，连续装配保持原函数引用', () => {
  const dirsBefore = dirs.length
  for (let index = 0; index < 2; index += 1) {
    const dir = mkdtempSync(join(tmpdir(), 'rd-reload-'))
    dirs.push(dir)
    const registered = []
    const { ctx, service, original } = fixtureContext(registered)
    apply(ctx, { memory: { directory: dir } })
    assert.equal(service.register, original, 'tools.register 必须保持宿主原引用')
    assert.ok(registered.some((tool) => tool.name === 'memory_save'))
    assert.ok(registered.some((tool) => tool.name === 'github_workflow'))
  }
  assert.equal(dirs.length - dirsBefore, 2)
})

test('旧版残留的共享 register 自有覆盖会被清理并恢复原型方法', () => {
  const registered = []
  const prototype = {
    register(definition) {
      registered.push(definition)
      return () => {}
    },
  }
  const service = Object.create(prototype)
  service.register = () => {
    throw new Error('cannot create effect on inactive context')
  }
  const dir = mkdtempSync(join(tmpdir(), 'rd-reload-legacy-'))
  dirs.push(dir)
  const ctx = {
    tools: service,
    systemPrompt: { section: () => () => {} },
    webServer: { register: () => () => {} },
    effect: (fn) => fn(),
    workingDirectory: { get: () => undefined },
    subprocess: {},
  }
  apply(ctx, { memory: { directory: dir } })
  assert.equal(Object.hasOwn(service, 'register'), false, '自有覆盖必须被清理')
  assert.equal(service.register, prototype.register)
  assert.ok(registered.some((tool) => tool.name === 'github_workflow'))
})

test('显式包装后的记忆工具调用仍进入耗时统计', async () => {
  resetToolTiming()
  const dir = mkdtempSync(join(tmpdir(), 'rd-reload-timing-'))
  dirs.push(dir)
  const registered = []
  const { ctx, service, original } = fixtureContext(registered)
  apply(ctx, { memory: { directory: dir } })
  const save = registered.find((tool) => tool.name === 'memory_save')
  const result = await save.execute({
    type: 'template',
    title: '热重载计时回归',
    body: '工具在原生命名注册前完成计时包装，调用记录应进入耗时统计。',
  })
  assert.equal(result.ok, true)
  assert.equal(service.register, original)
  assert.ok(summarizeToolTiming().some((row) => row.tool === 'memory_save' && row.calls === 1))
})
