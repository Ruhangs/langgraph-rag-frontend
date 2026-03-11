"use client";

import { Thread } from "@/components/thread";
import { StreamProvider } from "@/providers/Stream";
import { ThreadProvider } from "@/providers/Thread";
import { ArtifactProvider } from "@/components/thread/artifact";
import { Toaster } from "sonner";

/**
 * ChatContainer - Client Boundary
 *
 * 这是应用的客户端边界组件，所有需要客户端 React hooks 的组件
 * 都应该在这个组件内部。父组件 page.tsx 是 Server Component，
 * 可以在这个组件之前执行数据获取等服务器端逻辑。
 */
export function ChatContainer() {
  return (
    <>
      <Toaster />
      <ThreadProvider>
        <StreamProvider>
          <ArtifactProvider>
            <Thread />
          </ArtifactProvider>
        </StreamProvider>
      </ThreadProvider>
    </>
  );
}
