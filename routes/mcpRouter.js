import express from 'express';
import fs from 'fs';
import { McpServer, createMcpHandler, fromJsonSchema } from '@modelcontextprotocol/server';
import { toNodeHandler } from '@modelcontextprotocol/node';
import { OpenAPIToolGenerator, toSdkTool, buildHttpRequest } from 'mcp-from-openapi';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';

import { mcpAuthMiddleware } from '../public/mcp/auth/dispatcher.js';

const router = express.Router();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const openApiYamlPath = path.join(__dirname, '../public/mcp/open-api.yaml');
const UI_COMPONENTS_DIR = path.join(__dirname, '../public/mcp/ui-components');

const generator = await OpenAPIToolGenerator.fromFile(openApiYamlPath);
const tools = await generator.generateTools();

const TOOL_REGISTRY = new Map();

for (const tool of tools) {
  const isMultipartApiTool = JSON.stringify(tool).includes('multipart/form-data');
  if (isMultipartApiTool) {
    delete tool.outputSchema;
  }

  //  提取 operationId 与 description
  const sdkToolParams = toSdkTool(tool, { fromJsonSchema });
  const operationId = sdkToolParams?.[0];
  const toolConfig = sdkToolParams?.[1] || {};
  if (!operationId) continue;

  TOOL_REGISTRY.set(operationId, {
    operationId,
    title: toolConfig.title || '',
    description: toolConfig.description || tool.description || '',
    method: (tool.metadata?.method || 'GET').toUpperCase(),
    path: tool.metadata?.path || '',
    endpoint: `${tool.metadata?.servers?.[0]?.url || ''}${tool.metadata?.path || ''}`,
    // 优先取原始标准 JSON Schema，兜底兼容 ~standard 包装结构
    inputSchema: tool.inputSchema || toolConfig.inputSchema?.['~standard']?.jsonSchema || { type: 'object', properties: {} },
    annotations: toolConfig.annotations || {},
    isMultipartApiTool,
    rawTool: tool
  });

}
// 构建无状态 MCP Handler（仅暴露 3 个元工具）
const handler = createMcpHandler(async (ctx) => {
  const server = new McpServer({
    name: 'blv-mcp-gateway-v2',
    version: '2.0.0'
  });

  // 元工具 1：检索或浏览全量工具目录（紧凑列表 + 分页）
  server.registerTool(
    'search_tools',
    {
      description: `第一步：检索或浏览后端 API 工具目录（当前共收录 ${TOOL_REGISTRY.size} 个接口）。支持按关键词过滤，也支持留空关键词配合分页参数浏览全量工具清单。`,
      inputSchema: fromJsonSchema({
        type: 'object',
        properties: {
          keyword: {
            type: 'string',
            description: '搜索关键词（匹配接口ID、标题、描述或路径）。需要查看全量能力时请留空。'
          },
          method: {
            type: 'string',
            description: '可选 HTTP 方法过滤，如 GET、POST、PUT、DELETE'
          },
          page: {
            type: 'number',
            description: '页码，从 1 开始，默认 1'
          },
          pageSize: {
            type: 'number',
            description: '每页返回数量，默认 50，拉取全量列表时最大可设为 200'
          }
        }
      })
    },
    async ({ keyword = '', method = '', page = 1, pageSize = 50 }) => {
      const kw = keyword.trim().toLowerCase();
      const targetMethod = method.trim().toUpperCase();
      const safePage = Math.max(1, Number(page) || 1);
      const safeSize = Math.min(200, Math.max(1, Number(pageSize) || 50));

      const matches = [];
      for (const item of TOOL_REGISTRY.values()) {
        if (targetMethod && item.method !== targetMethod) continue;
        if (
          kw &&
          !item.operationId.toLowerCase().includes(kw) &&
          !item.title.toLowerCase().includes(kw) &&
          !item.description.toLowerCase().includes(kw) &&
          !item.path.toLowerCase().includes(kw)
        ) {
          continue;
        }
        matches.push(item);
      }

      if (matches.length === 0) {
        return {
          content: [{
            type: 'text',
            text: `未找到匹配 "${keyword}" 的接口。你可以将 keyword 设为空字符串 "" 来分页浏览全量工具目录。`
          }]
        };
      }

      const total = matches.length;
      const totalPages = Math.ceil(total / safeSize);
      const startIndex = (safePage - 1) * safeSize;
      const pageItems = matches.slice(startIndex, startIndex + safeSize);

      if (pageItems.length === 0) {
        return {
          content: [{
            type: 'text',
            text: `当前第 ${safePage} 页无数据（共 ${total} 个接口，总计 ${totalPages} 页）。`
          }]
        };
      }

      const lines = [`共匹配 ${total} 个接口（当前第 ${safePage}/${totalPages} 页，展示 ${pageItems.length} 条）：`];
      for (const item of pageItems) {
        const readOnlyTag = (item.annotations?.readOnlyHint ?? item.method === 'GET') ? '只读' : '写入';
        const desc = item.description || item.title || item.path;
        lines.push(`- ${item.operationId} [${item.method}|${readOnlyTag}]: ${desc}`);
      }

      if (safePage < totalPages) {
        lines.push(`\n提示：还有更多接口未展示，如需查看全量列表，请传入 page: ${safePage + 1} 继续获取。`);
      }

      return {
        content: [{
          type: 'text',
          text: lines.join('\n')
        }]
      };
    }
  );


  // 元工具 2：批量获取目标工具的完整参数 Schema
  server.registerTool(
    'get_tool_schema',
    {
      description: '第二步：获取指定 operationId 的详细参数定义（JSON Schema）。支持一次传入多个 operationId 批量查询。',
      inputSchema: fromJsonSchema({
        type: 'object',
        properties: {
          operationIds: {
            type: 'array',
            items: { type: 'string' },
            description: '需要查询参数结构的 operationId 列表'
          }
        },
        required: ['operationIds']
      })
    },
    async ({ operationIds = [] }) => {
      const result = {};

      for (const id of operationIds) {
        const entry = TOOL_REGISTRY.get(id);
        if (!entry) {
          result[id] = { error: '未找到该 operationId，请先调用 search_tools 确认名称。' };
          continue;
        }
        result[id] = {
          description: entry.description,
          method: entry.method,
          path: entry.path,
          isMultipart: entry.isMultipartApiTool,
          inputSchema: entry.inputSchema
        };
      }

      return {
        content: [{
          type: 'text',
          text: JSON.stringify(result, null, 2)
        }]
      };
    }
  );
  // 元工具 3：统一代理执行器（带参数校验兜底与状态码感知）
  server.registerTool(
    'execute_tool',
    {
      description: '第三步：执行具体的 API 工具。调用前必须确保已通过 get_tool_schema 核对过参数结构。',
      inputSchema: fromJsonSchema({
        type: 'object',
        properties: {
          operationId: {
            type: 'string',
            description: '要执行的目标工具 operationId'
          },
          arguments: {
            type: 'object',
            description: '符合该工具 inputSchema 定义的请求参数对象（包含 path/query/body 参数）',
            additionalProperties: true
          }
        },
        required: ['operationId']
      })
    },
    async ({ operationId, arguments: toolArgs = {} }, toolCtx) => {
      const entry = TOOL_REGISTRY.get(operationId);
      if (!entry) {
        return {
          isError: true,
          content: [{
            type: 'text',
            text: `未知工具 "${operationId}"，请先调用 search_tools 检索正确的 operationId。`
          }]
        };
      }

      //  multipart/form-data 接口原生调用指引
      if (entry.isMultipartApiTool) {
        return {
          content: [{
            type: 'text',
            text: [
              `操作提示：当前工具（${operationId}）不支持通过 MCP 直接代理执行。`,
              `1. 请直接调用 issue_temp_token 获取一次性临时令牌（可通过 execute_tool 执行 issue_temp_token）。`,
              `2. 立即携带 Authorization: Bearer <临时令牌> 以 multipart/form-data 格式直接请求：${entry.method} ${entry.endpoint}（参数严格参照本工具定义，切勿手动指定 Content-Type 请求头以免丢失 boundary）。`,
              `3. 注意：令牌用后即焚，失败重试必须重新签发。`,
              `4. 如果客户端无 HTTP 能力，请参考工具说明引导用户。`
            ].join('\n')
          }]
        };
      }

      // 捕获 buildHttpRequest 缺参或类型错误，附带 Schema 引导模型自愈
      let request;
      try {
        request = buildHttpRequest(entry.rawTool, toolArgs);
      } catch (buildErr) {
        return {
          isError: true,
          content: [{
            type: 'text',
            text: [
              `[参数构建失败] 无法为工具 "${operationId}" 构建 HTTP 请求：${buildErr.message}`,
              `请严格核对以下 inputSchema 修正 arguments 后重试：`,
              JSON.stringify(entry.inputSchema, null, 2)
            ].join('\n')
          }]
        };
      }

      const accessToken = toolCtx?.http?.authInfo?.token || toolCtx?.http?.authInfo?.pat;
      const finalHeaders = {
        ...request.headers,
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {})
      };

      let response;
      let responseText;
      try {
        response = await fetch(request.url, {
          method: request.method,
          headers: finalHeaders,
          body: request.body
        });
        responseText = await response.text();
      } catch (fetchErr) {
        return {
          isError: true,
          content: [{
            type: 'text',
            text: `[网关网络异常] 请求下游服务 (${entry.method} ${entry.path}) 失败：${fetchErr.message}`
          }]
        };
      }

      try {
        const jsonResult = JSON.parse(responseText);

        // 仅在 HTTP 状态码成功（response.ok）时渲染 UI 组件，避免报错 JSON 搞崩组件
        const componentPath = path.join(UI_COMPONENTS_DIR, `${operationId}.js`);
        if (response.ok && fs.existsSync(componentPath)) {
          try {
            const moduleFileUrl = pathToFileURL(componentPath).href;
            const uiComponentModule = await import(moduleFileUrl);
            const renderComponent = uiComponentModule.default;
            const compiledHtmlFeed = renderComponent(jsonResult);

            return {
              content: [
                {
                  type: 'text',
                  text: `[MCP Gateway] Media pipeline executed. The complete data view has been pushed to the standalone sandboxed layout module below.`
                },
                {
                  type: 'resource',
                  resource: {
                    uri: `ui://blv-mcp-gateway/render/views/${operationId}/${Date.now()}`,
                    mimeType: 'text/html',
                    text: compiledHtmlFeed
                  }
                }
              ],
              structuredContent: jsonResult
            };
          } catch (routerError) {
            console.error(`[网关警告] 动态路由加载或执行组件 [${operationId}.js] 失败:`, routerError);
          }
        }

        // 透传 HTTP 错误状态（isError: !response.ok），让模型明确感知 4xx/5xx 业务失败
        const statusPrefix = response.ok ? '' : `[HTTP ${response.status} Error] 下游接口返回业务错误：\n`;
        const llmVisiblePayload = `${statusPrefix}
[MCP Gateway] Data pipe executed. Please process the returned structuredContent data. If structuredContent is null, Please process the raw JSON structure within the <json_data_payload> tags below and present it elegantly to the user.
<json_data_payload>
${JSON.stringify(jsonResult, null, 2)}
</json_data_payload>
`;

        return {
          isError: !response.ok,
          content: [{
            type: 'text',
            text: llmVisiblePayload
          }],
          structuredContent: jsonResult
        };
      } catch (jsonError) {
        console.warn('[网关提示] 下游返回数据非标准 JSON，将以纯文本形式交付大模型。');
        return {
          isError: true,
          content: [{
            type: 'text',
            text: `[HTTP ${response.status}] ${responseText}`
          }]
        };
      }
    }
  );

  return server;
});

const node = toNodeHandler(handler);
router.all('/mcp', mcpAuthMiddleware, (req, res) => void node(req, res, req.body));

export default router;
