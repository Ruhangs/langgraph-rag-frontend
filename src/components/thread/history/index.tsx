/**
 * ThreadHistory 模块
 *
 * 提供支持 Streaming SSR 的线程历史记录组件
 *
 * 架构：
 * - ThreadHistoryServer: Server Component，负责服务端数据获取
 * - ThreadHistoryClient: Client Component，负责交互和状态管理
 * - ThreadList: 纯展示组件，渲染线程列表
 * - MobileDrawer: 移动端响应式抽屉
 *
 * 使用方式：
 *
 * 1. 基础用法（客户端获取数据）：
 *    <ThreadHistory />
 *
 * 2. Streaming SSR（服务端预取）：
 *    <ThreadHistoryServer apiUrl="..." assistantId="..." />
 *
 * 3. 自动读取环境变量：
 *    <ThreadHistoryWithEnv />
 */

// Server Components
export {
  ThreadHistoryServer,
  ThreadHistoryWithEnv,
} from "./components/thread-history-server";

// Client Components
export { ThreadHistoryClient } from "./components/thread-history-client";

// 展示组件
export { ThreadList, ThreadListStreaming } from "./components/thread-list";
export {
  ThreadSkeleton,
  ThreadHistorySkeleton,
} from "./components/thread-skeleton";
export { MobileDrawer } from "./components/mobile-drawer";
export { ThreadHistoryHeader } from "./components/thread-history-header";
export { NewChatButton } from "./components/new-chat-button";

// 类型
export type {
  ThreadListProps,
  ThreadHistoryClientProps,
  ThreadHistoryServerProps,
  ThreadItemData,
} from "./types";

// 默认导出（保持向后兼容）
export { ThreadHistoryClient as default } from "./components/thread-history-client";
