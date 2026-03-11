"use client";

import { Message, Checkpoint } from "@langchain/langgraph-sdk";
import { AssistantMessage, AssistantMessageLoading } from "../messages/ai";
import { HumanMessage } from "../messages/human";
import { DO_NOT_RENDER_ID_PREFIX } from "@/lib/ensure-tool-responses";

interface MessageListProps {
  messages: Message[];
  isLoading: boolean;
  firstTokenReceived: boolean;
  hasNoAIOrToolMessages: boolean;
  streamInterrupt: unknown;
  handleRegenerate: (parentCheckpoint: Checkpoint | null | undefined) => void;
}

/**
 * MessageList - 消息列表组件
 *
 * 负责渲染所有聊天消息，包括：
 * - 人类消息
 * - AI 消息
 * - 工具调用
 * - 加载状态
 */
export function MessageList({
  messages,
  isLoading,
  firstTokenReceived,
  hasNoAIOrToolMessages,
  streamInterrupt,
  handleRegenerate,
}: MessageListProps) {
  return (
    <>
      {messages
        .filter((m) => !m.id?.startsWith(DO_NOT_RENDER_ID_PREFIX))
        .map((message, index) =>
          message.type === "human" ? (
            <HumanMessage
              key={message.id || `${message.type}-${index}`}
              message={message}
              isLoading={isLoading}
            />
          ) : (
            <AssistantMessage
              key={message.id || `${message.type}-${index}`}
              message={message}
              isLoading={isLoading}
              handleRegenerate={handleRegenerate}
              allMessages={messages}
              messageIndex={index}
            />
          ),
        )}
      {/* 特殊渲染情况下，没有AI/工具消息，但有中断。我们需要在消息列表之外呈现它 */}
      {hasNoAIOrToolMessages && !!streamInterrupt && (
        <AssistantMessage
          key="interrupt-msg"
          message={undefined}
          isLoading={isLoading}
          handleRegenerate={handleRegenerate}
          allMessages={messages}
          messageIndex={0}
        />
      )}
      {isLoading && !firstTokenReceived && <AssistantMessageLoading />}
    </>
  );
}
