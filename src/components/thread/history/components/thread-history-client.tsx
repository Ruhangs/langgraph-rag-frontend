"use client";

import { Thread } from "@langchain/langgraph-sdk";
import { useQueryState, parseAsBoolean } from "nuqs";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import {
  useArtifactOpen,
  useArtifactContext,
} from "@/components/thread/artifact";
import { useThreads } from "@/providers/Thread";
import { ThreadList } from "./thread-list";
import { ThreadSkeleton } from "./thread-skeleton";
import { MobileDrawer } from "./mobile-drawer";
import { ThreadHistoryHeader } from "./thread-history-header";
import { NewChatButton } from "./new-chat-button";
import { Suspense, useEffect, useState, useCallback } from "react";

interface ThreadHistoryClientProps {
  /** 服务端预取的初始线程列表 */
  initialThreads?: Thread[];
}

/**
 * ThreadHistoryClient - 历史记录客户端组件
 *
 * 负责：
 * 1. 客户端状态管理
 * 2. 交互处理（点击、删除）
 * 3. 响应式布局（桌面端/移动端）
 *
 * Streaming SSR 支持：
 * - 优先展示 initialThreads（来自服务端）
 * - 客户端加载状态时显示骨架屏
 */
export function ThreadHistoryClient({
  initialThreads,
}: ThreadHistoryClientProps) {
  const isLargeScreen = useMediaQuery("(min-width: 1024px)");
  const [chatHistoryOpen, setChatHistoryOpen] = useQueryState(
    "chatHistoryOpen",
    parseAsBoolean.withDefault(true),
  );
  const [threadId, setThreadId] = useQueryState("threadId");
  const [, setArtifactContext] = useArtifactContext();
  const [, closeArtifact] = useArtifactOpen();

  // 使用服务端数据或客户端数据
  const {
    threads: clientThreads,
    deleteThread,
    threadsLoading,
    getThreads,
    setThreads,
  } = useThreads();

  // 合并服务端和客户端数据
  const [isHydrated, setIsHydrated] = useState(false);

  useEffect(() => {
    setIsHydrated(true);
    // 如果有初始数据，使用它
    if (initialThreads && initialThreads.length > 0) {
      setThreads(initialThreads);
    } else {
      // 否则从客户端获取
      getThreads().then(setThreads).catch(console.error);
    }
  }, [initialThreads, setThreads, getThreads]);

  const threads =
    isHydrated && clientThreads.length > 0
      ? clientThreads
      : initialThreads || [];

  const isLoading = !isHydrated || threadsLoading;

  const handleNewChat = useCallback(() => {
    setThreadId(null);
    closeArtifact();
    setArtifactContext({});
  }, [setThreadId, closeArtifact, setArtifactContext]);

  const handleThreadClick = useCallback(
    (id: string) => {
      if (id !== threadId) {
        setThreadId(id);
        closeArtifact();
        setArtifactContext({});
      }
    },
    [threadId, setThreadId, closeArtifact, setArtifactContext],
  );

  const handleDelete = useCallback(
    async (id: string) => {
      try {
        await deleteThread(id);
      } catch (error) {
        console.error("删除线程失败:", error);
      }
    },
    [deleteThread],
  );

  return (
    <>
      {/* 桌面端侧边栏 */}
      <aside
        className={`hidden h-screen flex-col border-r border-gray-200 bg-white transition-all duration-300 ease-in-out lg:flex ${chatHistoryOpen ? "w-75" : "w-0 overflow-hidden"} `}
      >
        {chatHistoryOpen && (
          <div className="animate-in slide-in-from-left-2 flex h-full flex-col duration-300">
            <ThreadHistoryHeader
              chatHistoryOpen={chatHistoryOpen}
              onToggle={() => setChatHistoryOpen(!chatHistoryOpen)}
            />

            <div className="p-3">
              <NewChatButton onNewChat={handleNewChat} />
            </div>

            <div className="px-4 py-2">
              <h3 className="text-xs font-medium tracking-wider text-gray-400 uppercase">
                历史对话
              </h3>
            </div>

            <div className="flex-1 overflow-hidden px-2 pb-4">
              {isLoading && threads.length === 0 ? (
                <ThreadSkeleton count={6} />
              ) : (
                <Suspense fallback={<ThreadSkeleton count={6} />}>
                  <ThreadList
                    threads={threads}
                    currentThreadId={threadId}
                    onThreadClick={handleThreadClick}
                    onDelete={handleDelete}
                  />
                </Suspense>
              )}
            </div>
          </div>
        )}
      </aside>

      {/* 移动端抽屉 */}
      <MobileDrawer
        open={!!chatHistoryOpen && !isLargeScreen}
        onClose={() => setChatHistoryOpen(false)}
        threads={threads}
        currentThreadId={threadId}
        onThreadClick={handleThreadClick}
        onDelete={handleDelete}
        loading={isLoading && threads.length === 0}
      />
    </>
  );
}
