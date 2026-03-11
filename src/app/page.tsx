import { ChatContainer } from "@/components/chat-container";
import LoadingSkeleton from "./loading";
import { Suspense } from "react";

/**
 * HomePage - Server Component
 *
 * 这是服务端渲染的入口页面，负责：
 * 1. 服务端数据预取（如需要）
 * 2. SEO 优化（metadata）
 * 3. 渲染 Loading 状态
 *
 * 实际的聊天界面在 ChatContainer (Client Component) 中
 */
export default function HomePage() {
  return (
    <Suspense fallback={<LoadingSkeleton />}>
      <ChatContainer />
    </Suspense>
  );
}
