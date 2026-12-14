/**
 * DSH home 解析：运行时数据默认跟随宿主的 DSH_HOME，而不是固定写到 OS 用户目录。
 */

import { homedir } from 'node:os'
import { join, resolve } from 'node:path'

/**
 * 展开 DSH_HOME 的字面值；未设置或全空白时回退到 ~/.dsh。
 * @param {string} raw - 已 trim 的 DSH_HOME
 * @param {string} home - OS 用户目录
 * @returns {string} 展开后的路径
 */
function expandDshHome(raw, home) {
  if (raw === '') return join(home, '.dsh')
  if (raw === '~') return home
  if (raw.startsWith('~/') || raw.startsWith('~\\')) return join(home, raw.slice(2))
  return raw
}

/**
 * 解析 DSH home：非空 DSH_HOME 优先，结果统一为绝对路径。
 * @param {object} [env] - 环境变量映射
 * @param {() => string} [homeDir] - OS 用户目录，测试可注入
 * @returns {string} 规范化的 DSH home
 */
export function resolveDshHome(env = process.env, homeDir = homedir) {
  let home
  try {
    home = homeDir()
  } catch {
    home = process.cwd()
  }
  const raw = typeof env?.DSH_HOME === 'string' ? env.DSH_HOME.trim() : ''
  return resolve(expandDshHome(raw, home))
}

/**
 * rd-suite 的运行数据目录。
 * @param {object} [env] - 环境变量映射
 * @param {() => string} [homeDir] - OS 用户目录，测试可注入
 * @returns {string} <DSH_HOME>/rd-suite
 */
export function rdSuiteDirectory(env = process.env, homeDir = homedir) {
  return join(resolveDshHome(env, homeDir), 'rd-suite')
}
