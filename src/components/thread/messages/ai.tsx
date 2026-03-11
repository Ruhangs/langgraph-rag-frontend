"use client";

import { parsePartialJson } from "@langchain/core/output_parsers";
import { useStreamContext } from "@/providers/Stream";
import { Checkpoint, Message, ToolMessage } from "@langchain/langgraph-sdk";
import { getContentString } from "../utils";
import { BranchSwitcher, CommandBar } from "./shared";
import { MarkdownText } from "../markdown-text";
import { LoadExternalComponent } from "@langchain/langgraph-sdk/react-ui";
import { cn } from "@/lib/utils";
import { MessageContentComplex } from "@langchain/core/messages";
import { Fragment, useMemo } from "react";
import { isAgentInboxInterruptSchema } from "@/lib/agent-inbox-interrupt";
import { ThreadView } from "../agent-inbox";
import { useQueryState, parseAsBoolean } from "nuqs";
import { GenericInterruptView } from "./generic-interrupt";
import { useArtifact } from "../artifact";
import { Actions, Bubble } from "@ant-design/x";
import {
  Collapse,
  Card,
  Spin,
  Typography,
  Tag,
  Space,
  Badge,
  theme,
  Flex,
  Button,
} from "antd";
import {
  LoadingOutlined,
  ToolOutlined,
  LinkOutlined,
  SearchOutlined,
  GlobalOutlined,
  FileTextOutlined,
  RedoOutlined,
  LikeOutlined,
  DislikeOutlined,
} from "@ant-design/icons";
import { motion, AnimatePresence } from "framer-motion";
const { Text, Paragraph } = Typography;
const { useToken } = theme;

// ============================================
// 类型定义
// ============================================

interface ToolCall {
  id?: string;
  name: string;
  args: Record<string, any>;
  type?: string;
}

interface SearchResult {
  title?: string;
  url?: string;
  content?: string;
  snippet?: string;
  source?: string;
}

// ============================================
// 工具函数
// ============================================

function parseAnthropicStreamedToolCalls(
  content: MessageContentComplex[],
): ToolCall[] {
  const toolCallContents = content.filter((c) => c.type === "tool_use" && c.id);

  return toolCallContents.map((tc) => {
    const toolCall = tc as Record<string, any>;
    let json: Record<string, any> = {};
    if (toolCall?.input) {
      try {
        json = parsePartialJson(toolCall.input) ?? {};
      } catch {
        // Pass
      }
    }
    return {
      name: toolCall.name ?? "",
      id: toolCall.id ?? "",
      args: json,
      type: "tool_call",
    };
  });
}

// 判断是否为搜索相关工具
function isSearchTool(toolName: string): boolean {
  const searchKeywords = [
    "search",
    "tavily",
    "google",
    "bing",
    "web",
    "crawl",
    "fetch",
  ];
  return searchKeywords.some((keyword) =>
    toolName.toLowerCase().includes(keyword),
  );
}

// 解析工具结果为结构化数据
function parseToolResult(content: string): SearchResult[] | null {
  try {
    const parsed = JSON.parse(content);
    // 处理搜索结果数组
    if (Array.isArray(parsed)) {
      return parsed.map((item) => {
        if (item.type === "Document") {
          const sources = item.metadata.source.split('/')
          return {
            title: '',
            url: '',
            content: item.page_content,
            snippet: item.page_content,
            source: sources[sources.length - 1]
          }
        }
        return {
          title: item.title || item.name,
          url: item.url || item.link || item.href,
          content: item.content || item.snippet || item.description,
          snippet: item.snippet || item.description || item.content,
        }
      });
    }
    // 处理包含 results/results 字段的对象
    if (parsed.results || parsed.sources || parsed.items) {
      const items = parsed.results || parsed.sources || parsed.items;
      if (Array.isArray(items)) {
        return items.map((item) => ({
          title: item.title || item.name,
          url: item.url || item.link || item.href,
          content: item.content || item.snippet || item.description,
          snippet: item.snippet || item.description || item.content,
        }));
      }
    }
    // 如果是单个结果对象
    if (parsed.title || parsed.url) {
      return [
        {
          title: parsed.title,
          url: parsed.url || parsed.link,
          content: parsed.content || parsed.snippet,
          snippet: parsed.snippet || parsed.description || parsed.content,
        },
      ];
    }
    return null;
  } catch {
    return null;
  }
}

// 获取工具调用的描述文本
function getToolDescription(
  toolName: string,
  args: Record<string, any>,
): string {
  return `调用 ${toolName} 工具`;
}

// ============================================
// 组件: 工具调用加载状态
// ============================================

function ToolCallLoading({ toolCall }: { toolCall: ToolCall }) {
  const { token } = useToken();
  const description = getToolDescription(toolCall.name, toolCall.args);
  const isSearch = isSearchTool(toolCall.name);

  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      className="my-2"
    >
      <div
        className="flex items-center gap-3 rounded-lg px-4 py-3"
        style={{
          backgroundColor: token.colorInfoBg,
          border: `1px solid ${token.colorInfoBorder}`,
        }}
      >
        <Spin
          indicator={
            <LoadingOutlined
              spin
              style={{ color: token.colorInfo }}
            />
          }
          size="small"
        />
        <Space
          direction="vertical"
          size={0}
        >
          <Text style={{ color: token.colorInfoText }}>
            <Space>
              {isSearch ? <SearchOutlined /> : <ToolOutlined />}
              <span>正在{description}...</span>
            </Space>
          </Text>
          <Text
            type="secondary"
            style={{ fontSize: 12 }}
          >
            工具: {toolCall.name}
          </Text>
        </Space>
      </div>
    </motion.div>
  );
}

// ============================================
// 组件: 工具结果卡片
// ============================================

function ToolResultCard({
  toolCall,
  toolResult,
  resultIndex,
}: {
  toolCall: ToolCall;
  toolResult?: ToolMessage;
  resultIndex: number;
}) {
  const { token } = useToken();
  const [isExpanded, setIsExpanded] = useQueryState(
    `tool_expand_${resultIndex}`,
    parseAsBoolean.withDefault(false),
  );
  const isSearch = isSearchTool(toolCall.name);
  const parsedResults = toolResult?.content
    ? parseToolResult(String(toolResult.content))
    : null;

  const hasStructuredData = parsedResults && parsedResults.length > 0;
  const resultCount = hasStructuredData ? parsedResults.length : 0;

  // 生成摘要文本
  const getSummaryText = () => {
    if (hasStructuredData) {
      return `找到 ${resultCount} 个相关结果`;
    }
    return "执行完成";
  };

  const description = getToolDescription(toolCall.name, toolCall.args);

  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      className="my-2"
    >
      <Collapse
        ghost
        styles={{ 'header': { padding: 0 } }}
        activeKey={isExpanded ? [`tool_${resultIndex}`] : []}
        onChange={(keys) => setIsExpanded(keys.includes(`tool_${resultIndex}`))}
        items={[
          {
            key: `tool_${resultIndex}`,
            label: (
              <Space>
                {/* <CheckCircleOutlined style={{ color: token.colorSuccess }} /> */}
                <Text>{description}</Text>
                <Tag
                  style={{ fontSize: 12 }}
                  color={isSearch ? "blue" : "default"}
                >
                  {isSearch ? (
                    <>
                      <SearchOutlined /> 搜索
                    </>
                  ) : (
                    <>
                      <ToolOutlined /> 工具
                    </>
                  )}
                </Tag>
                <Text
                  type="secondary"
                  style={{ fontSize: 12 }}
                >
                  {getSummaryText()}
                </Text>
              </Space>
            ),
            children: (
              <div className="pt-2">
                {/* 参数显示 */}
                <div className="mb-3">
                  <Text
                    type="secondary"
                    style={{ fontSize: 12 }}
                  >
                    调用参数:
                  </Text>
                  <div
                    className="mt-1 rounded-md p-2"
                    style={{ backgroundColor: token.colorFillTertiary }}
                  >
                    {Object.entries(toolCall.args).map(([key, value]) => (
                      <div
                        key={key}
                        className="text-sm"
                      >
                        <Text type="secondary">{key}:</Text>{" "}
                        <Text>
                          {typeof value === "object"
                            ? JSON.stringify(value)
                            : String(value)}
                        </Text>
                      </div>
                    ))}
                  </div>
                </div>
                {/* 结构化结果显示 */}
                {hasStructuredData ? (
                  <div>
                    <Text
                      type="secondary"
                      style={{ fontSize: 12 }}
                    >
                      检索结果:
                    </Text>
                    <div className="mt-2 space-y-2">
                      <Flex vertical gap='small'>
                        {parsedResults.map((result, idx) => (
                          <Card
                            key={idx}
                            size="small"
                            className="w-full"
                            styles={{ body: { padding: 12 } }}
                          >
                            <div className="flex items-start gap-2">
                              <Badge
                                count={idx + 1}
                                style={{ backgroundColor: token.colorPrimary, marginTop: 3 }}
                              />
                              <div className="min-w-0 flex-1">
                                {result.title && (
                                  <Text
                                    strong
                                    className="block truncate cursor-pointer"
                                    style={{ color: token.colorLink, fontSize: 14, }}
                                    onClick={() => { window.open(result.url, '_blank'); }}
                                  >
                                    {result.title}
                                  </Text>
                                )}
                                {result.snippet && (
                                  <Paragraph
                                    ellipsis={{ rows: 3 }}
                                    style={{
                                      fontSize: 12,
                                      marginBottom: 0,
                                    }}
                                  >
                                    {result.snippet}
                                  </Paragraph>
                                )}
                                {result.source && (
                                  <Text
                                    style={{
                                      fontSize: 12,
                                      marginTop: 4,
                                      marginBottom: 0,
                                      color: token.colorPrimary
                                    }}
                                  >
                                    来源：{result.source}
                                  </Text>
                                )}
                              </div>
                            </div>
                          </Card>
                        ))}
                      </Flex>
                    </div>
                  </div>
                ) : toolResult ? (
                  // 非结构化结果显示
                  <div>
                    <Text
                      type="secondary"
                      style={{ fontSize: 12 }}
                    >
                      原始结果:
                    </Text>
                    <pre
                      className="mt-1 overflow-y-auto text-wrap rounded-md p-3 text-sm"
                      style={{
                        backgroundColor: token.colorFillTertiary,
                        maxHeight: 200,
                        fontFamily: "monospace",
                      }}
                    >
                      {typeof toolResult.content === "string"
                        ? toolResult.content
                        : JSON.stringify(toolResult.content, null, 2)}
                    </pre>
                  </div>
                ) : (
                  <Text type="secondary">等待工具返回结果...</Text>
                )}
              </div>
            ),
          },
        ]}
      />
    </motion.div>
  );
}

// ============================================
// 组件: 引用来源列表
// ============================================

function SourceReferences({ sources }: { sources: SearchResult[] }) {
  const { token } = useToken();

  if (!sources || sources.length === 0) return null;

  return (
    <div
      className="mt-4"
      style={{ borderColor: token.colorBorderSecondary }}
    >
      <Text
        type="secondary"
        style={{ fontSize: 12 }}
      >
        <FileTextOutlined /> 参考来源:
      </Text>
      <div className="mt-2 flex flex-wrap gap-2">
        {sources.map((source, idx) => (
          source.url ?
            <a
              key={idx}
              href={source.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs transition-colors hover:opacity-80"
              style={{
                backgroundColor: token.colorPrimaryBg,
                color: token.colorPrimary,
                maxWidth: 200,
              }}
              title={source.title || source.url}
            >
              <span className="truncate">{source.title || source.url}</span>
              <LinkOutlined style={{ fontSize: 10, flexShrink: 0 }} />
            </a> : <Tag color={token.colorPrimary}>{source.source}</Tag>
        ))}
      </div>
    </div>
  );
}

// ============================================
// 组件: 自定义 UI 组件渲染
// ============================================

function CustomComponent({
  message,
  thread,
}: {
  message: Message;
  thread: ReturnType<typeof useStreamContext>;
}) {
  const artifact = useArtifact();
  const { values } = useStreamContext();
  const customComponents = values.ui?.filter(
    (ui) => ui.metadata?.message_id === message.id,
  );

  if (!customComponents?.length) return null;
  return (
    <Fragment key={message.id}>
      {customComponents.map((customComponent) => (
        <LoadExternalComponent
          key={customComponent.id}
          stream={thread}
          message={customComponent}
          meta={{ ui: customComponent, artifact }}
        />
      ))}
    </Fragment>
  );
}

// ============================================
// 组件: 中断处理
// ============================================

interface InterruptProps {
  interrupt?: unknown;
  isLastMessage: boolean;
  hasNoAIOrToolMessages: boolean;
}

function Interrupt({
  interrupt,
  isLastMessage,
  hasNoAIOrToolMessages,
}: InterruptProps) {
  const fallbackValue = Array.isArray(interrupt)
    ? (interrupt as Record<string, any>[])
    : (((interrupt as { value?: unknown } | undefined)?.value ??
      interrupt) as Record<string, any>);

  return (
    <>
      {isAgentInboxInterruptSchema(interrupt) &&
        (isLastMessage || hasNoAIOrToolMessages) && (
          <ThreadView interrupt={interrupt} />
        )}
      {interrupt &&
        !isAgentInboxInterruptSchema(interrupt) &&
        (isLastMessage || hasNoAIOrToolMessages) ? (
        <GenericInterruptView interrupt={fallbackValue} />
      ) : null}
    </>
  );
}

// ============================================
// 主组件: AssistantMessage
// ============================================

export function AssistantMessage({
  message,
  isLoading,
  handleRegenerate,
  allMessages,
  messageIndex,
}: {
  message: Message | undefined;
  isLoading: boolean;
  handleRegenerate: (parentCheckpoint: Checkpoint | null | undefined) => void;
  allMessages?: Message[];
  messageIndex?: number;
}) {
  const content = message?.content ?? [];
  const contentString = getContentString(content);
  const [displayToolCalls] = useQueryState(
    "displayToolCalls",
    parseAsBoolean.withDefault(true),
  );

  const thread = useStreamContext();
  const isLastMessage =
    thread.messages[thread.messages.length - 1].id === message?.id;
  const hasNoAIOrToolMessages = !thread.messages.find(
    (m) => m.type === "ai" || m.type === "tool",
  );
  const meta = message ? thread.getMessagesMetadata(message) : undefined;
  const threadInterrupt = thread.interrupt;

  const parentCheckpoint = meta?.firstSeenState?.parent_checkpoint;
  const anthropicStreamedToolCalls = Array.isArray(content)
    ? parseAnthropicStreamedToolCalls(content)
    : undefined;

  const hasToolCalls =
    message &&
    "tool_calls" in message &&
    message.tool_calls &&
    message.tool_calls.length > 0;
  const hasAnthropicToolCalls = !!anthropicStreamedToolCalls?.length;
  const isToolResult = message?.type === "tool";

  // 收集所有搜索结果作为引用来源 (必须在条件返回前调用)
  const allSources = useMemo(() => {
    const sources: SearchResult[] = [];
    if (allMessages && messageIndex !== undefined) {
      // 查找当前 AI 消息之前的所有工具消息
      for (let i = messageIndex - 1; i >= 0; i--) {
        const msg = allMessages[i];
        if (msg.type === "tool" && msg.content) {
          const parsed = parseToolResult(String(msg.content));
          if (parsed) {
            sources.push(...parsed);
          }
        }
        // 如果遇到另一个 AI 消息就停止
        if (msg.type === "ai") break;
      }
    }
    return sources;
  }, [allMessages, messageIndex]);

  // 获取所有工具调用 (必须在条件返回前调用)
  const allToolCalls: ToolCall[] = useMemo(() => {
    const calls: ToolCall[] = [];
    if (
      hasToolCalls &&
      message &&
      "tool_calls" in message &&
      message.tool_calls
    ) {
      calls.push(...message.tool_calls);
    }
    if (hasAnthropicToolCalls && anthropicStreamedToolCalls) {
      calls.push(...anthropicStreamedToolCalls);
    }
    return calls;
  }, [
    hasToolCalls,
    hasAnthropicToolCalls,
    message,
    anthropicStreamedToolCalls,
  ]);

  // 判断当前工具调用是否有对应的结果 (必须在条件返回前调用)
  const getToolCallStatus = (
    toolCall: ToolCall,
  ): "loading" | "complete" | "no_result" => {
    if (!allMessages || messageIndex === undefined) return "no_result";

    // 查找对应的工具消息
    const toolCallId = toolCall.id;
    if (!toolCallId) return "no_result";

    const toolResult = allMessages.find(
      (m) => m.type === "tool" && m.tool_call_id === toolCallId,
    );

    if (toolResult) return "complete";

    // 如果是最后一条消息且正在加载，显示 loading
    if (isLoading && isLastMessage) return "loading";

    return "no_result";
  };

  // 隐藏纯工具结果消息（它们会被关联到对应的 AI 消息中显示）
  if (isToolResult && !displayToolCalls) {
    return null;
  }

  // 工具结果消息单独渲染（如果没有关联的 AI 消息）
  if (isToolResult) {
    return null
  }

  const actionList = hasToolCalls ? [
    {
      key: "copy",
      label: "复制",
      actionRender: () => {
        return <Actions.Copy text={contentString} />;
      },
    },
    {
      key: 'retry',
      label: '重新生成',
      icon: <RedoOutlined />,
    }
  ] : [
    {
      key: "copy",
      label: "复制",
      actionRender: () => {
        return <Actions.Copy text={contentString} />;
      },
    },
    {
      key: 'retry',
      label: '重新生成',
      icon: <RedoOutlined />,
    },
    {
      key: 'like',
      label: '喜欢',
      icon: <LikeOutlined />,
    },
    {
      key: 'dialike',
      label: '不喜欢',
      icon: <DislikeOutlined />,
    }
  ]

  return (
    // <XProvider locale={zhCN}>
    <div className="group/message mr-auto flex w-full items-start">
      <div className="flex w-full flex-col gap-2">
        <Bubble
          content={
            <>
              {/* 工具调用区域 */}
              <AnimatePresence>
                {displayToolCalls && allToolCalls.length > 0 && (
                  <div className="mb-2">
                    {allToolCalls.map((toolCall, idx) => {
                      const status = getToolCallStatus(toolCall);
                      const toolResult = allMessages?.find(
                        (m) => m.type === "tool" && m.tool_call_id === toolCall.id,
                      ) as ToolMessage | undefined;

                      if (status === "loading") {
                        return (
                          <ToolCallLoading
                            key={toolCall.id || idx}
                            toolCall={toolCall}
                          />
                        );
                      }

                      return (
                        <ToolResultCard
                          key={toolCall.id || idx}
                          toolCall={toolCall}
                          toolResult={toolResult}
                          resultIndex={messageIndex ? messageIndex + idx : idx}
                        />
                      );
                    })}
                  </div>
                )}
              </AnimatePresence>

              {/* AI 回复内容 */}
              {contentString.length > 0 && (
                <div>
                  <MarkdownText>{contentString}</MarkdownText>
                  {/* 挂载引用来源 */}
                  {allSources.length > 0 && (
                    <SourceReferences sources={allSources} />
                  )}
                </div>
              )}

              {/* 自定义 UI 组件 */}
              {message && (
                <CustomComponent
                  message={message}
                  thread={thread}
                />
              )}

              {/* 中断处理 */}
              <Interrupt
                interrupt={threadInterrupt}
                isLastMessage={isLastMessage}
                hasNoAIOrToolMessages={hasNoAIOrToolMessages}
              />
            </>
          }
          footer={(content, { key, extraInfo }) => (
            <Actions
              fadeIn={true}
              items={actionList}
              onClick={({ key }) => {
                console.log(key);
                // if (key === "edit") {
                //   setValue(value);
                //   setEditable([
                //     editable[0],
                //     { ...(editable[1] as any), editing: key === "edit" },
                //   ]);
                // }
              }}
            />
          )}
          loading={isLoading}
          variant="borderless"
        />
      </div>
    </div>
    // </XProvider>
  );
}
