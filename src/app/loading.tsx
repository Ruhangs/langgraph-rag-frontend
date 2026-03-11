import React from "react";

const ThreadListSkeleton = () => (
  <div className="mt-4 flex w-full flex-col gap-2">
    {[1, 2, 3, 4, 5].map((i) => (
      <div
        key={i}
        className="w-full px-4 py-3"
      >
        <div className="h-4 w-3/4 animate-pulse rounded bg-gray-200" />
      </div>
    ))}
  </div>
);

const ToolCallSkeleton = () => (
  <div className="mx-auto mb-8 w-full max-w-lg space-y-4">
    {/* 模拟工具调用卡片 */}
    <div className="overflow-hidden rounded-lg border border-gray-100 shadow-sm">
      <div className="flex justify-between border-b border-gray-100 bg-gray-50 px-4 py-2">
        <div className="h-4 w-24 animate-pulse rounded bg-gray-200" />
        <div className="h-4 w-40 animate-pulse rounded bg-gray-200" />
      </div>
      <div className="space-y-2 p-4">
        <div className="flex justify-between border-b border-gray-50 pb-2">
          <div className="h-3 w-4 animate-pulse rounded bg-gray-200" />
          <div className="h-3 w-8 animate-pulse rounded bg-gray-100" />
        </div>
        <div className="flex justify-between">
          <div className="h-3 w-4 animate-pulse rounded bg-gray-200" />
          <div className="h-3 w-8 animate-pulse rounded bg-gray-100" />
        </div>
      </div>
    </div>

    {/* 模拟结果卡片 */}
    <div className="flex items-center space-x-4 rounded-lg border border-gray-100 bg-gray-50 p-4">
      <div className="h-4 w-20 animate-pulse rounded bg-gray-200" />
      <div className="h-4 w-full animate-pulse rounded bg-gray-100" />
    </div>
  </div>
);

export default function LoadingSkeleton() {
  return (
    <div className="flex h-screen w-full overflow-hidden bg-white text-sm">
      {/* 左侧侧边栏骨架 */}
      <aside className="flex w-64 flex-col border-r border-gray-100 bg-[#fcfcfc]">
        <div className="flex items-center justify-between p-4">
          <div className="flex items-center gap-2">
            <div className="size-5 animate-pulse rounded bg-gray-200" />
            <div className="h-5 w-24 animate-pulse rounded bg-gray-200" />
          </div>
          <div className="size-5 animate-pulse rounded bg-gray-100" />
        </div>

        <div className="mt-2 px-4">
          <div className="h-10 w-full animate-pulse rounded-md bg-blue-100/50" />
        </div>

        <div className="mt-6 px-4">
          <div className="mb-4 h-3 w-16 animate-pulse rounded bg-gray-200" />
          <ThreadListSkeleton />
        </div>

        <div className="mt-auto border-t border-gray-50 p-4">
          <div className="size-8 animate-pulse rounded-full bg-gray-200" />
        </div>
      </aside>

      {/* 右侧主内容区骨架 */}
      <main className="relative flex flex-1 flex-col">
        {/* 顶部标题栏（隐藏或透明占位） */}
        <div className="flex h-12 w-full items-center justify-center border-b border-transparent">
          <div className="h-4 w-32 animate-pulse rounded bg-gray-100" />
        </div>

        {/* 聊天内容区 */}
        <div className="flex flex-1 flex-col items-center overflow-y-auto p-8">
          <div className="w-full max-w-3xl space-y-12">
            <ToolCallSkeleton />
            <ToolCallSkeleton />
            {/* 模拟最后的一句文本回复 */}
            <div className="mx-auto w-full max-w-lg">
              <div className="h-4 w-32 animate-pulse rounded bg-gray-200" />
            </div>
          </div>
        </div>

        {/* 底部输入框区域 */}
        <div className="flex justify-center p-6">
          <div className="flex h-36 w-full max-w-3xl flex-col justify-between rounded-2xl border border-gray-200 bg-gray-50 p-4">
            <div className="h-4 w-32 animate-pulse rounded bg-gray-200" />
            <div className="flex items-center justify-between">
              <div className="flex gap-4">
                <div className="h-5 w-24 animate-pulse rounded bg-gray-200" />
                <div className="h-5 w-24 animate-pulse rounded bg-gray-200" />
              </div>
              <div className="size-8 animate-pulse rounded-full bg-blue-200" />
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
