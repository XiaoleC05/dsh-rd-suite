/**
 * 运行时数据路径跟随 DSH_HOME 的回归验证。
 *
 * 用隔离的临时用户目录与 DSH_HOME，确认未配置 memory.directory 时默认写入不会落到
 * 旧用户目录，并保持未设置 DSH_HOME 时的旧默认语义。
 */
import assert from 'node:assert/strict'
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { after, test } from 'node:test'

import { resolveDshHome, rdSuiteDirectory } from '../lib/dsh-home.js'
import { auditHistoryFile, auditHistoryPath } from '../code-pipeline/lib/history.js'
import { memoryFile } from '../memory/lib/store.js'

const workspaces = []
const originalDshHome = process.env.DSH_HOME
const originalHome = process.env.HOME
const originalUserProfile = process.env.USERPROFILE

after(() => {
  for (const workspace of workspaces) rmSync(workspace, { recursive: true, force: true })
  restoreEnv('DSH_HOME', originalDshHome)
  restoreEnv('HOME', originalHome)
  restoreEnv('USERPROFILE', originalUserProfile)
})

/** 恢复单个环境变量，未设置时删除。 */
function restoreEnv(name, value) {
  if (value === undefined) delete process.env[name]
  else process.env[name] = value
}

/** 建一个隔离临时目录并登记清理。 */
function workspace(prefix) {
  const directory = mkdtempSync(join(tmpdir(), prefix))
  workspaces.push(directory)
  return directory
}

test('DSH_HOME 非空时优先，并去掉首尾空白', () => {
  const target = workspace('rd-dsh-home-')
  const home = () => 'C:\\Users\\fixture'
  assert.equal(resolveDshHome({ DSH_HOME: `  ${target}  ` }, home), resolve(target))
  assert.equal(rdSuiteDirectory({ DSH_HOME: target }, home), join(target, 'rd-suite'))
})

test('DSH_HOME 未设置或全空白时回退到用户目录的 .dsh', () => {
  const home = 'C:\\Users\\fixture'
  assert.equal(resolveDshHome({}, () => home), join(home, '.dsh'))
  assert.equal(resolveDshHome({ DSH_HOME: '   ' }, () => home), join(home, '.dsh'))
})

test('DSH_HOME 支持 ~ 与 ~/ 前缀展开', () => {
  const home = 'C:\\Users\\fixture'
  assert.equal(resolveDshHome({ DSH_HOME: '~' }, () => home), resolve(home))
  assert.equal(resolveDshHome({ DSH_HOME: '~/data/dsh' }, () => home), join(home, 'data', 'dsh'))
  assert.equal(resolveDshHome({ DSH_HOME: '~\\data\\dsh' }, () => home), join(home, 'data', 'dsh'))
})

test('memoryFile 与审计历史默认路径落在 DSH_HOME 下', () => {
  const target = workspace('rd-dsh-home-')
  process.env.DSH_HOME = target
  assert.equal(memoryFile(), join(target, 'rd-suite', 'memory.json'))
  assert.equal(auditHistoryPath(), join(target, 'rd-suite', 'audit-history.json'))
  assert.equal(auditHistoryPath({ DSH_HOME: target }), join(target, 'rd-suite', 'audit-history.json'))
})

test('显式传入 home 的 auditHistoryFile 保持旧路径语义', () => {
  const home = workspace('rd-home-')
  assert.equal(auditHistoryFile(home), join(home, '.dsh', 'rd-suite', 'audit-history.json'))
})

test('未配置 memory.directory 时 memory_save 写 DSH_HOME 而不是用户目录', async () => {
  const fakeHome = workspace('rd-fake-home-')
  const target = workspace('rd-dsh-home-')
  process.env.USERPROFILE = fakeHome
  process.env.HOME = fakeHome
  process.env.DSH_HOME = target

  const { apply } = await import('../memory/index.js')
  const registered = []
  apply({ tools: { register: (definition) => registered.push(definition) } }, {})
  const save = registered.find((tool) => tool.name === 'memory_save')
  const result = await save.execute({
    type: 'pitfall',
    title: 'DSH_HOME 默认目录回归',
    body: '未配置 directory 时，memory_save 应写入 DSH_HOME 下的 rd-suite 目录。',
  })

  assert.equal(result.ok, true)
  const redirected = join(target, 'rd-suite', 'memory.json')
  assert.equal(existsSync(redirected), true, 'DSH_HOME 下应生成记忆文件')
  assert.equal(
    existsSync(join(fakeHome, '.dsh', 'rd-suite', 'memory.json')),
    false,
    '用户目录不应被写入',
  )
  const document = JSON.parse(readFileSync(redirected, 'utf8'))
  assert.deepEqual(document.entries.map((entry) => entry.title), ['DSH_HOME 默认目录回归'])
})

test('显式 memory.directory 仍然优先于 DSH_HOME', async () => {
  const configured = workspace('rd-memory-config-')
  const target = workspace('rd-dsh-home-')
  process.env.DSH_HOME = target

  const { apply } = await import('../memory/index.js')
  const registered = []
  const ctx = { tools: { register: (definition) => registered.push(definition) } }
  apply(ctx, { directory: configured })
  const save = registered.find((tool) => tool.name === 'memory_save')
  await save.execute({
    type: 'template',
    title: '显式目录优先回归',
    body: '配置了 directory 时仍按配置目录保存，不受 DSH_HOME 影响。',
  })

  assert.equal(existsSync(join(configured, 'memory.json')), true)
  assert.equal(existsSync(join(target, 'rd-suite', 'memory.json')), false)
})

test('DSH_HOME 未设置时回退路径与 homedir() 一致', () => {
  delete process.env.DSH_HOME
  assert.equal(resolveDshHome(), join(homedir(), '.dsh'))
})
