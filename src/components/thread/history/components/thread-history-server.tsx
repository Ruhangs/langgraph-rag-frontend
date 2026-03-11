import { Thread } from "@langchain/langgraph-sdk";
import { validate } from "uuid";
import { ThreadHistoryClient } from "./thread-history-client";
import { ThreadHistorySkeleton } from "./thread-skeleton";
import { Suspense } from "react";

interface ThreadHistoryServerProps {
  apiUrl?: string;
  assistantId?: string;
  apiKey?: string;
}

/**
 * 获取线程搜索元数据
 */
function getThreadSearchMetadata(
  assistantId: string,
): { graph_id: string } | { assistant_id: string } {
  if (validate(assistantId)) {
    return { assistant_id: assistantId };
  } else {
    return { graph_id: assistantId };
  }
}

/**
 * 服务端获取线程列表
 *
 * 支持 Streaming SSR，数据可以流式传输到客户端
 */
async function fetchThreads(
  apiUrl: string,
  assistantId: string,
  apiKey?: string,
): Promise<Thread[]> {
  try {
    // 服务端直接调用 LangGraph API
    const response = await fetch(`${apiUrl}/threads/search`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(apiKey && { "X-Api-Key": apiKey }),
      },
      body: JSON.stringify({
        metadata: getThreadSearchMetadata(assistantId),
        limit: 100,
      }),
      // 启用缓存，但每30秒重新验证
      next: { revalidate: 30 },
    });

    if (!response.ok) {
      console.error("获取线程列表失败:", response.statusText);
      return [];
    }

    const threads: Thread[] = await response.json();
    return threads;
  } catch (error) {
    console.error("获取线程列表出错:", error);
    return [];
  }
}

/**
 * ThreadHistoryServer - 历史记录服务端组件
 *
 * Streaming SSR 实现：
 * 1. 服务端获取线程列表
 * 2. 流式传输到客户端
 * 3. 客户端展示骨架屏 -> 逐步渲染真实数据
 */
async function ThreadHistoryContent({
  apiUrl,
  assistantId,
  apiKey,
}: ThreadHistoryServerProps) {
  // 如果没有配置，直接渲染客户端组件
  if (!apiUrl || !assistantId) {
    return <ThreadHistoryClient />;
  }

  // 服务端获取数据
  const threads = await fetchThreads(apiUrl, assistantId, apiKey);

  // 将数据传递给客户端组件
  return <ThreadHistoryClient initialThreads={threads} />;
}

/**
 * 主入口组件
 *
 * 使用 Suspense 实现 Streaming SSR：
 * - 服务端正在获取数据时，展示骨架屏
 * - 数据准备好后，流式传输到客户端
 */
export function ThreadHistoryServer(props: ThreadHistoryServerProps) {
  return (
    <Suspense fallback={<ThreadHistorySkeletonWrapper />}>
      <ThreadHistoryContent {...props} />
    </Suspense>
  );
}

/**
 * 骨架屏包装器 - 保持布局一致
 */
function ThreadHistorySkeletonWrapper() {
  return (
    <aside className="hidden h-screen w-75 flex-col border-r border-gray-200 bg-white lg:flex">
      <ThreadHistorySkeleton />
    </aside>
  );
}

/**
 * 获取环境变量的服务端组件版本
 */
export async function ThreadHistoryWithEnv() {
  // 服务端读取环境变量
  const apiUrl = process.env.NEXT_PUBLIC_API_URL;
  const assistantId = process.env.NEXT_PUBLIC_ASSISTANT_ID;
  const apiKey = process.env.LANGSMITH_API_KEY;

  return (
    <ThreadHistoryServer
      apiUrl={apiUrl}
      assistantId={assistantId}
      apiKey={apiKey}
    />
  );
}
