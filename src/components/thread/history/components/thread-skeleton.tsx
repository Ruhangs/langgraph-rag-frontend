"use client";

import { Skeleton } from "antd";

/**
 * ThreadSkeleton - 线程列表骨架屏
 *
 * 用于 Streaming SSR 的 loading 状态展示
 */
export function ThreadSkeleton({ count = 5 }: { count?: number }) {
  return (
    <div className="flex h-full w-full flex-col items-start justify-start gap-2 overflow-y-scroll [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-gray-300 [&::-webkit-scrollbar-track]:bg-transparent">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="w-full px-2 py-2"
        >
          <Skeleton.Input
            active
            block
            style={{ height: "2.5rem" }}
          />
        </div>
      ))}
    </div>
  );
}

/**
 * ThreadHistorySkeleton - 完整历史记录骨架屏
 */
export function ThreadHistorySkeleton() {
  return (
    <div className="flex h-full w-full flex-col gap-4">
      {/* Header Skeleton */}
      <div className="flex w-full items-center justify-between px-4 pt-1.5">
        <Skeleton.Input
          active
          style={{ width: 120, height: 28 }}
        />
        <Skeleton.Button
          active
          shape="circle"
          size="small"
        />
      </div>

      {/* New Chat Button Skeleton */}
      <div className="flex w-full items-center gap-2 px-3">
        <Skeleton.Button
          active
          block
          style={{ height: 36 }}
        />
        <Skeleton.Button
          active
          shape="circle"
          size="default"
        />
      </div>

      {/* Thread List Label Skeleton */}
      <div className="flex w-full items-center px-3">
        <Skeleton.Input
          active
          style={{ width: 60, height: 16 }}
        />
      </div>

      {/* Thread List Skeleton */}
      <div className="w-full flex-1 pl-3">
        <ThreadSkeleton count={8} />
      </div>
    </div>
  );
}
