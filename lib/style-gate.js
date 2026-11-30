/**
 * 输出风格门禁（研发模式自己的实现）。
 *
 * 思想来自对话助手插件的 style 模块，按研发模式重写：去代码、词表命中、两档动作。
 * 不改写文本、不存正文、不调用外部程序。
 */
import { appendFileSync, mkdirSync } from 'node:fs'
import { dirname } from 'node:path'

/** 默认词表：套话与 AI 腔的常见标记。 */
export const DEFAULT_BANNED = Object.freeze([
  '赋能',
  '闭环',
  '一站式',
  '极致体验',
  '重塑',
  '抓手',
  '矩阵',
  '不仅',
  '总而言之',
  '希望这能帮到你',
  '作为一个AI',
  '需要注意的是',
  '在当今',
])

/** 默认阈值。 */
export const DEFAULT_MIN_SCORE = 80

/**
 * 去掉代码块与行内代码：中文词出现在代码里不算文风问题。
 * @param {string} text - 原始文本
 * @returns {string} 只剩正文
 */
export function stripCode(text) {
  return String(text ?? '')
    .replace(/```[\s\S]*?```/gu, ' ')
    .replace(/`[^`\n]*`/gu, ' ')
}

/**
 * 切句：按中文句末标点与换行。
 * @param {string} text - 正文
 * @returns {string[]} 句子
 */
export function splitSentences(text) {
  return stripCode(text)
    .split(/[。！？!?\n]+/u)
    .map((item) => item.trim())
    .filter((item) => item !== '')
}

/**
 * 检查一段输出。
 * @param {{ text: string, banned?: readonly string[], minScore?: number }} input - 输入
 * @returns {{ score: number, hits: string[], sentences: number, cv: number, passed: boolean }} 结果
 */
export function checkStyle({ text, banned = DEFAULT_BANNED, minScore = DEFAULT_MIN_SCORE }) {
  const prose = stripCode(text)
  const hits = banned.filter((word) => prose.includes(word))
  const sentences = splitSentences(prose)
  const lengths = sentences.map((item) => item.length)
  const mean =
    lengths.length === 0 ? 0 : lengths.reduce((sum, value) => sum + value, 0) / lengths.length
  const variance =
    lengths.length === 0
      ? 0
      : lengths.reduce((sum, value) => sum + (value - mean) ** 2, 0) / lengths.length
  const cv = mean === 0 ? 0 : Math.sqrt(variance) / mean
  let score = 100 - hits.length * 8
  if (sentences.length >= 5 && cv < 0.25) score -= 10
  score = Math.max(0, Math.min(100, Math.round(score)))
  return {
    score,
    hits,
    sentences: sentences.length,
    cv: Number(cv.toFixed(3)),
    passed: score >= minScore,
  }
}

/**
 * 写一条门禁记录（只记命中与分数，不记正文）。
 * @param {string} logFile - 日志文件路径
 * @param {object} record - 记录内容
 * @returns {boolean} 是否写入成功
 */
export function appendStyleRecord(logFile, record) {
  try {
    mkdirSync(dirname(logFile), { recursive: true })
    appendFileSync(
      logFile,
      JSON.stringify({ at: new Date().toISOString(), ...record }) + '\n',
      'utf8',
    )
    return true
  } catch {
    return false
  }
}

/**
 * 生成改写指令：给模型的自纠提示，不含正文。
 * @param {{ hits: string[], score: number }} result - 检查结果
 * @returns {string} 一行指令
 */
export function rewriteInstruction(result) {
  const words = Array.isArray(result?.hits) ? result.hits : []
  const target = words.length > 0 ? `去掉这些词：${words.join('、')}` : '把句子写得更短、更具体'
  return `这一段用词与句式太像模板（${result?.score ?? 0} 分）：${target}；保留结论与数字，删掉铺垫。`
}
