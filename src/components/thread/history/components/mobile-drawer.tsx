"use client";

import { Drawer } from "antd";
import { Thread } from "@langchain/langgraph-sdk";
import { ThreadList } from "./thread-list";
import { ThreadHistorySkeleton } from "./thread-skeleton";

interface MobileDrawerProps {
  open: boolean;
  onClose: () => void;
  threads: Thread[];
  currentThreadId: string | null;
  onThreadClick: (threadId: string) => void;
  onDelete: (threadId: string) => void;
  loading?: boolean;
}

/**
 * MobileDrawer - 移动端历史记录抽屉
 *
 * 响应式设计，在小屏幕下显示为抽屉
 */
export function MobileDrawer({
  open,
  onClose,
  threads,
  currentThreadId,
  onThreadClick,
  onDelete,
  loading = false,
}: MobileDrawerProps) {
  return (
    <Drawer
      open={open}
      onClose={onClose}
      title="历史对话"
      placement="left"
      size={300}
      className="lg:hidden"
      styles={{
        body: { padding: 0 },
      }}
    >
      <div className="flex h-full flex-col">
        {loading ? (
          <div className="p-4">
            <ThreadHistorySkeleton />
          </div>
        ) : (
          <div className="flex-1 overflow-hidden p-2">
            <ThreadList
              threads={threads}
              currentThreadId={currentThreadId}
              onThreadClick={(id) => {
                onThreadClick(id);
                onClose();
              }}
              onDelete={onDelete}
            />
          </div>
        )}
      </div>
    </Drawer>
  );
}
