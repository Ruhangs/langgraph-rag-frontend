import { Thread } from "@langchain/langgraph-sdk";

/**
 * ThreadHistory 组件类型定义
 */

export interface ThreadListProps {
  threads: Thread[];
  currentThreadId: string | null;
  onThreadClick: (threadId: string) => void;
  onDelete: (threadId: string) => void;
}

export interface ThreadHistoryClientProps {
  /** 初始线程列表（来自服务端） */
  initialThreads?: Thread[];
  /** 是否使用服务端数据 */
  useServerData?: boolean;
}

export interface ThreadHistoryServerProps {
  apiUrl: string;
  assistantId: string;
  apiKey?: string;
}

export interface ThreadItemData {
  threadId: string;
  displayText: string;
  isActive: boolean;
}
