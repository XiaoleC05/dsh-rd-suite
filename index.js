/**
 * 研发套件的融合插件（包根 Loader 行）。
 *
 * 一个插件主体同时承载：
 *   - GitHub Issue 优先流程（github_workflow 工具与提示词 section）
 *   - 长期记忆（memory_* 工具与只读路由）
 *   - 概览页的数据源（/dsh-code-pipeline/api/status）
 *   - 工具耗时统计
 *
 * 代码修正（code_standardize / code_list_files、写后自动格式化、模块关闭审计）
 * 已按需求下线：代码格式交给项目自己的 oxfmt / prettier / eslint / biome，
 * 我们只保留只读的 status 路由给概览页用。
 */
import z from '@deepseek-ai/schemastery'
import { homedir } from 'node:os'
import * as github from './github/index.js'
import * as memory from './memory/index.js'
import { wrapToolForTiming } from './lib/tool-timing.js'
import { auditHistoryFile } from './code-pipeline/lib/history.js'
import { collectStatus } from './code-pipeline/lib/status.js'
import { collectRoots, pickHttpRoot } from './code-pipeline/lib/roots.js'
import {
  createRequestGuard,
  rejectionPayload,
  REJECTION_HEADERS,
} from './code-pipeline/lib/trust.js'
import { errorPayload } from './code-pipeline/lib/payload.js'

export const name = 'rd-suite'

/** 成员声明的服务并集。 */
export const inject = ['webServer', 'tools', 'systemPrompt', 'subprocess', 'workingDirectory']

/**
 * 融合配置。
 *
 * 格式审查与 GitHub 流程都是模式的固定流程，不再有开关；这两个字段只为兼容
 * 既有 profile 覆盖（按行 id 传入的旧值）而保留，读入后不使用。
 */
export const Config = z.object({
  githubIssueFirstWorkflow: z.boolean().default(false),
  codePipeline: z.any(),
  memory: z.any(),
})

/** 概览页读的状态接口前缀：保持不变，前端无需改。 */
const API_PREFIX = '/dsh-code-pipeline/api'

/**
 * 组装融合插件。
 * @param ctx - Cordis 宿主上下文
 * @param config - 融合配置
 */
export function apply(ctx, config) {
  // 工具注册处包一层计时：耗时统计对调用方完全透明。
  if (
    ctx?.tools !== null &&
    typeof ctx?.tools === 'object' &&
    typeof ctx.tools.register === 'function'
  ) {
    const original = ctx.tools.register.bind(ctx.tools)
    ctx.tools.register = (definition, ...rest) => original(wrapToolForTiming(definition), ...rest)
  }

  memory.apply(
    ctx,
    config?.memory !== null && typeof config?.memory === 'object' ? config.memory : {},
  )

  // 只读状态路由：版本、轮次、审计历史与工具耗时，供概览页使用。
  const guard = createRequestGuard({ maxBytes: 2 * 1024 * 1024 })
  const jsonResponse = (value) =>
    new Response(JSON.stringify(value), {
      status: 200,
      headers: { 'content-type': 'application/json; charset=utf-8', ...REJECTION_HEADERS },
    })
  const effect = typeof ctx.effect === 'function' ? ctx.effect.bind(ctx) : null
  if (effect === null) return
  effect(() =>
    ctx.webServer.register({
      kind: 'exact',
      path: `${API_PREFIX}/status`,
      resource: async (request) => {
        const rejection = guard(request)
        if (rejection) {
          return new Response(JSON.stringify(rejectionPayload(rejection.code)), { status: 403 })
        }
        try {
          const picked = pickHttpRoot(
            collectRoots(ctx),
            new URL(request.url).searchParams.get('root'),
          )
          if (picked.root === null)
            return jsonResponse({ ok: true, warnings: [picked.error ?? 'no-workspace'] })
          return jsonResponse({
            ok: true,
            root: picked.root,
            ...collectStatus({ root: picked.root, historyFile: auditHistoryFile(homedir()) }),
          })
        } catch (cause) {
          ctx.logger?.warn?.(
            'rd-suite: status handler failed: ' +
              (cause instanceof Error ? cause.message : String(cause)),
          )
          return new Response(JSON.stringify(errorPayload('internal')), { status: 500 })
        }
      },
    }),
  )

  // The GitHub flow is part of the mode: the member always registers its prompt
  // section and tool, and only keeps accepting the legacy setting for older
  // profile patches.
  github.apply(ctx, {
    githubIssueFirstWorkflow: config?.githubIssueFirstWorkflow === true,
  })
}
