"use client";

import { v4 as uuidv4 } from "uuid";
import { ReactNode, useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { useStreamContext } from "@/providers/Stream";
import { useState, FormEvent } from "react";
import { ArrowDownOutlined, UploadOutlined } from "@ant-design/icons";
import { Checkpoint, Message } from "@langchain/langgraph-sdk";
import { AssistantMessage } from "./messages/ai";
import { HumanMessage } from "./messages/human";
import {
  DO_NOT_RENDER_ID_PREFIX,
  ensureToolCallsHaveResponses,
} from "@/lib/ensure-tool-responses";
import { TooltipIconButton } from "./tooltip-icon-button";
import {
  PanelRightOpen,
  PanelRightClose,
  MessageSquarePlus,
  XIcon,
  Send,
} from "lucide-react";
import { useQueryState, parseAsBoolean } from "nuqs";
import { StickToBottom, useStickToBottomContext } from "use-stick-to-bottom";
import ThreadHistory from "./history";
import { toast } from "sonner";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { ContentBlocksPreview } from "./ContentBlocksPreview";
import {
  useArtifactOpen,
  ArtifactContent,
  ArtifactTitle,
  useArtifactContext,
} from "./artifact";
import { getContentString } from "./utils";
import { Sender } from "@ant-design/x";
import { PaperClipOutlined } from "@ant-design/icons";
import {
  App,
  Flex,
  Button,
  Divider,
  Dropdown,
  GetRef,
  MenuProps,
  message,
} from "antd";
import { useFileUpload } from "@/hooks/use-file-upload";
const Switch = Sender.Switch;

function StickyToBottomContent(props: {
  content: ReactNode;
  footer?: ReactNode;
  className?: string;
  contentClassName?: string;
}) {
  const context = useStickToBottomContext();
  return (
    <div
      ref={context.scrollRef}
      style={{ width: "100%", height: "100%" }}
      className={props.className}
    >
      <div
        ref={context.contentRef}
        className={props.contentClassName}
      >
        {props.content}
      </div>

      {props.footer}
    </div>
  );
}

function ScrollToBottom(props: { className?: string }) {
  const { isAtBottom, scrollToBottom } = useStickToBottomContext();

  if (isAtBottom) return null;
  return (
    <Button
      className={props.className}
      icon={<ArrowDownOutlined />}
      onClick={() => scrollToBottom()}
    >
      滑到底部
    </Button>
  );
}

export function Thread() {
  const [artifactContext, setArtifactContext] = useArtifactContext();
  const [artifactOpen, closeArtifact] = useArtifactOpen();

  const [threadId, _setThreadId] = useQueryState("threadId");
  const [chatHistoryOpen, setChatHistoryOpen] = useQueryState(
    "chatHistoryOpen",
    parseAsBoolean.withDefault(false),
  );
  const [displayToolCalls, setDisplayToolCalls] = useQueryState(
    "displayToolCalls",
    parseAsBoolean.withDefault(false),
  );
  const [input, setInput] = useState("");
  const {
    contentBlocks,
    setContentBlocks,
    handleFileUpload,
    dropRef,
    removeBlock,
    resetBlocks: _resetBlocks,
    dragOver,
    handlePaste,
  } = useFileUpload();
  const [firstTokenReceived, setFirstTokenReceived] = useState(false);
  const isLargeScreen = useMediaQuery("(min-width: 1024px)");

  const stream = useStreamContext();
  const messages = stream.messages;
  const isLoading = stream.isLoading;

  const lastError = useRef<string | undefined>(undefined);

  const setThreadId = (id: string | null) => {
    _setThreadId(id);

    // close artifact and reset artifact context
    closeArtifact();
    setArtifactContext({});
  };

  useEffect(() => {
    if (!stream.error) {
      lastError.current = undefined;
      return;
    }
    try {
      const message = (stream.error as any).message;
      if (!message || lastError.current === message) {
        // Message has already been logged. do not modify ref, return early.
        return;
      }

      // Message is defined, and it has not been logged yet. Save it, and send the error
      lastError.current = message;
      toast.error("An error occurred. Please try again.", {
        description: (
          <p>
            <strong>Error:</strong> <code>{message}</code>
          </p>
        ),
        richColors: true,
        closeButton: true,
      });
    } catch {
      // no-op
    }
  }, [stream.error]);

  // TODO: this should be part of the useStream hook
  const prevMessageLength = useRef(0);
  useEffect(() => {
    if (
      messages.length !== prevMessageLength.current &&
      messages?.length &&
      messages[messages.length - 1].type === "ai"
    ) {
      setFirstTokenReceived(true);
    }

    prevMessageLength.current = messages.length;
  }, [messages]);

  const handleSubmit = () => {
    if ((input.trim().length === 0 && contentBlocks.length === 0) || isLoading)
      return;
    setFirstTokenReceived(false);

    const newHumanMessage: Message = {
      id: uuidv4(),
      type: "human",
      content: [
        ...(input.trim().length > 0 ? [{ type: "text", text: input }] : []),
        ...contentBlocks,
      ] as Message["content"],
    };

    const toolMessages = ensureToolCallsHaveResponses(stream.messages);

    const context =
      Object.keys(artifactContext).length > 0 ? artifactContext : undefined;

    stream.submit(
      { messages: [...toolMessages, newHumanMessage], context },
      {
        streamMode: ["values"],
        streamSubgraphs: true,
        streamResumable: true,
        optimisticValues: (prev) => ({
          ...prev,
          context,
          messages: [
            ...(prev.messages ?? []),
            ...toolMessages,
            newHumanMessage,
          ],
        }),
      },
    );

    setInput("");
    setContentBlocks([]);
  };

  const handleRegenerate = (
    parentCheckpoint: Checkpoint | null | undefined,
  ) => {
    // Do this so the loading state is correct
    prevMessageLength.current = prevMessageLength.current - 1;
    setFirstTokenReceived(false);
    stream.submit(undefined, {
      checkpoint: parentCheckpoint,
      streamMode: ["values"],
      streamSubgraphs: true,
      streamResumable: true,
    });
  };

  const chatStarted = !!threadId || !!messages.length;
  const hasNoAIOrToolMessages = !messages.find(
    (m) => m.type === "ai" || m.type === "tool",
  );

  return (
    <div className="flex h-screen w-full overflow-hidden">
      <div className="relative hidden lg:flex">
        <motion.div
          className="absolute z-20 h-full overflow-hidden border-r bg-white"
          style={{ width: 300 }}
          animate={
            isLargeScreen
              ? { x: chatHistoryOpen ? 0 : -300 }
              : { x: chatHistoryOpen ? 0 : -300 }
          }
          initial={{ x: -300 }}
          transition={
            isLargeScreen
              ? { type: "spring", stiffness: 300, damping: 30 }
              : { duration: 0 }
          }
        >
          <div
            className="relative h-full"
            style={{ width: 300 }}
          >
            <ThreadHistory />
          </div>
        </motion.div>
      </div>

      <div
        className={cn(
          "grid w-full grid-cols-[1fr_0fr] transition-all duration-500",
          artifactOpen && "grid-cols-[3fr_2fr]",
        )}
      >
        <motion.div
          className={cn(
            "relative flex min-w-0 flex-1 flex-col overflow-hidden",
            !chatStarted && "grid-rows-[1fr]",
          )}
          layout={isLargeScreen}
          animate={{
            marginLeft: chatHistoryOpen ? (isLargeScreen ? 300 : 0) : 0,
            width: chatHistoryOpen
              ? isLargeScreen
                ? "calc(100% - 300px)"
                : "100%"
              : "100%",
          }}
          transition={
            isLargeScreen
              ? { type: "spring", stiffness: 300, damping: 30 }
              : { duration: 0 }
          }
        >
          {!chatStarted && (
            <div className="absolute top-0 left-0 z-10 flex w-full items-center justify-between gap-3 p-2 pl-4">
              <div>
                {(!chatHistoryOpen || !isLargeScreen) && (
                  <Button
                    classNames={{ icon: "flex items-center" }}
                    type="text"
                    icon={
                      chatHistoryOpen ? (
                        <PanelRightOpen className="size-5" />
                      ) : (
                        <PanelRightClose className="size-5" />
                      )
                    }
                    onClick={() => setChatHistoryOpen((p) => !p)}
                  ></Button>
                )}
              </div>
            </div>
          )}
          {chatStarted && (
            <div className="z-10 grid grid-cols-3 px-3 py-2">
              <div className="">
                {(!chatHistoryOpen || !isLargeScreen) && (
                  <div className="flex items-center gap-2">
                    <Button
                      classNames={{ icon: "flex items-center" }}
                      type="text"
                      icon={
                        chatHistoryOpen ? (
                          <PanelRightOpen className="size-5" />
                        ) : (
                          <PanelRightClose className="size-5" />
                        )
                      }
                      onClick={() => setChatHistoryOpen((p) => !p)}
                    ></Button>
                    <TooltipIconButton
                      classNames={{ icon: "flex items-center" }}
                      icon={<MessageSquarePlus className="size-5" />}
                      type="text"
                      tooltip="新对话"
                      side="right"
                      onClick={() => setThreadId(null)}
                    ></TooltipIconButton>
                  </div>
                )}
                <motion.button
                  className="flex cursor-pointer items-center gap-2"
                  onClick={() => setThreadId(null)}
                  animate={{
                    marginLeft: !chatHistoryOpen ? 48 : 0,
                  }}
                  transition={{
                    type: "spring",
                    stiffness: 300,
                    damping: 30,
                  }}
                >
                  {/* 模型选择占位 */}
                </motion.button>
              </div>
              <div
                className="flex items-center justify-center"
                title={getContentString(messages[0]?.content || "")}
              >
                <span className="truncate text-ellipsis">
                  {getContentString(messages[0]?.content || "")}
                </span>
              </div>
            </div>
          )}
          <StickToBottom className="relative flex-1 overflow-hidden">
            <StickyToBottomContent
              className={cn(
                "absolute inset-0 overflow-y-scroll px-4 [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-gray-300 [&::-webkit-scrollbar-track]:bg-transparent",
                !chatStarted && "mt-[25vh] flex flex-col items-stretch",
                chatStarted && "grid grid-rows-[1fr_auto]",
              )}
              contentClassName="pt-8 pb-16 max-w-3xl mx-auto flex flex-col gap-1 w-full"
              content={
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
                  {/* 特殊渲染情况下，没有AI/工具消息，但有中断。我们需要在消息列表之外呈现它，因为没有要呈现的消息 */}
                  {hasNoAIOrToolMessages && !!stream.interrupt && (
                    <AssistantMessage
                      key="interrupt-msg"
                      message={undefined}
                      isLoading={isLoading}
                      handleRegenerate={handleRegenerate}
                      allMessages={messages}
                      messageIndex={0}
                    />
                  )}
                  {/* 加载状态 */}
                  {/* {isLoading && !firstTokenReceived && (
                    <AssistantMessageLoading />
                  )} */}
                </>
              }
              footer={
                <div className="sticky bottom-0 flex flex-col items-center gap-8 bg-white">
                  {!chatStarted && (
                    <div className="flex items-center gap-3">
                      <h1 className="text-2xl font-semibold tracking-tight">
                        您好，需要我为你做些什么？
                      </h1>
                    </div>
                  )}

                  <ScrollToBottom className="animate-in fade-in-0 zoom-in-95 absolute top-6" />

                  <div
                    ref={dropRef}
                    className={cn(
                      "relative z-10 mx-auto mb-8 w-full max-w-3xl rounded-2xl shadow-xs transition-all",
                      dragOver
                        ? "border-primary border-2 border-dotted"
                        : "border border-solid",
                    )}
                  >
                    <div className="mx-auto">
                      <Flex
                        vertical
                        gap="middle"
                      >
                        <Sender
                          loading={isLoading}
                          value={input}
                          placeholder="请输入你的问题..."
                          onChange={(v) => {
                            setInput(v);
                          }}
                          onSubmit={() => {
                            handleSubmit();
                          }}
                          onCancel={() => {
                            stream.stop();
                          }}
                          footer={(actionNode) => {
                            return (
                              <Flex
                                justify="space-between"
                                align="center"
                              >
                                <Flex
                                  gap="small"
                                  align="center"
                                >
                                  <Button
                                    type="text"
                                    icon={<PaperClipOutlined />}
                                  />
                                  <Switch
                                    value={displayToolCalls}
                                    checkedChildren={
                                      <div>工具调用内容: 显示</div>
                                    }
                                    unCheckedChildren={
                                      <div>工具调用内容: 隐藏</div>
                                    }
                                    onChange={(checked: boolean) => {
                                      setDisplayToolCalls(checked);
                                    }}
                                  />
                                </Flex>
                                <Flex align="center">{actionNode}</Flex>
                              </Flex>
                            );
                          }}
                          autoSize={{ minRows: 3, maxRows: 6 }}
                          suffix={false}
                        />
                      </Flex>
                    </div>

                    {/* <form
                      className="mx-auto grid max-w-3xl grid-rows-[1fr_auto] gap-2"
                    >
                      <ContentBlocksPreview
                        blocks={contentBlocks}
                        onRemove={removeBlock}
                      />
                      <textarea
                        id="message-input"
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        onPaste={handlePaste}
                        onKeyDown={(e) => {
                          if (
                            e.key === "Enter" &&
                            !e.shiftKey &&
                            !e.metaKey &&
                            !e.nativeEvent.isComposing
                          ) {
                            e.preventDefault();
                            const el = e.target as HTMLElement | undefined;
                            const form = el?.closest("form");
                            form?.requestSubmit();
                          }
                        }}
                        placeholder="请输入你的问题..."
                        className="field-sizing-content resize-none border-none bg-transparent p-3.5 pb-0 shadow-none ring-0 outline-none focus:ring-0 focus:outline-none"
                      />

                      <div className="flex items-center gap-6 p-2 pt-4">
                        <div>
                          <div className="flex items-center gap-2">
                            <Switch id='render-tool-calls' checked={displayToolCalls ?? false} onChange={(value: boolean) => setDisplayToolCalls(value)} />
                            <label
                              htmlFor="render-tool-calls"
                              className="text-sm text-gray-600"
                            >
                              隐藏工具调用内容
                            </label>
                          </div>
                        </div> */}
                    {/* TODO后续再看 */}
                    {/* <Upload
                          onChange={handleFileUpload}
                          accept="image/jpeg,image/png,image/gif,image/webp,application/pdf"
                        >
                          <Button type="primary" icon={<UploadOutlined />}>上传PDF</Button>
                        </Upload> */}
                    {/* {stream.isLoading ? (
                          <Button
                            type="primary"
                            shape="circle"
                            size="large"
                            className="ml-auto"
                            classNames={{ icon: 'flex items-center' }}
                            icon={<div className="size-5 bg-white" ></div>}
                            onClick={() => stream.stop()}
                          />
                        ) : (
                          <Button
                            type="primary"
                            className="ml-auto"
                            classNames={{ icon: 'flex items-center' }}
                            disabled={
                              isLoading ||
                              (!input.trim() && contentBlocks.length === 0)
                            }
                            shape="circle"
                            size="large"
                            icon={<Send className="size-5" />}
                            onClick={handleSubmit}
                          />
                        )}
                      </div>
                    </form> */}
                  </div>
                </div>
              }
            />
          </StickToBottom>
        </motion.div>
        {/* 这个是啥 */}
        <div className="relative flex flex-col border-l">
          <div className="absolute inset-0 flex min-w-[30vw] flex-col">
            <div className="grid grid-cols-[1fr_auto] border-b p-4">
              <ArtifactTitle className="truncate overflow-hidden" />
              <button
                onClick={closeArtifact}
                className="cursor-pointer"
              >
                <XIcon className="size-5" />
              </button>
            </div>
            <ArtifactContent className="relative grow" />
          </div>
        </div>
      </div>
    </div>
  );
}
