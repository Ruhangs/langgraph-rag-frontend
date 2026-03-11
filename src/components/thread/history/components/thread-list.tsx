"use client";

import { Thread } from "@langchain/langgraph-sdk";
import { Dropdown } from "antd";
import { DeleteOutlined } from "@ant-design/icons";
import { MoreVertical } from "lucide-react";
import { cn } from "@/lib/utils";
import { getContentString } from "../../utils";

interface ThreadListProps {
  threads: Thread[];
  currentThreadId: string | null;
  onThreadClick: (threadId: string) => void;
  onDelete: (threadId: string) => void;
}

/**
 * ThreadList - 线程列表展示组件
 *
 * 纯展示组件，负责渲染线程列表。
 * 支持 Streaming SSR，可以在服务端流式传输。
 */
export function ThreadList({
  threads,
  currentThreadId,
  onThreadClick,
  onDelete,
}: ThreadListProps) {
  if (threads.length === 0) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center gap-2 px-4 py-8 text-gray-400">
        <p className="text-sm">暂无历史对话</p>
        <p className="text-xs">开始一个新对话吧</p>
      </div>
    );
  }

  return (
    <div
      className="scrollbar-thin flex h-full w-full flex-col items-start justify-start gap-1 overflow-y-auto"
      style={{
        scrollbarWidth: "thin",
        scrollbarColor: "rgb(209 213 219) transparent",
      }}
    >
      {threads.map((thread) => {
        // 提取显示文本
        let displayText = thread.thread_id;
        if (
          typeof thread.values === "object" &&
          thread.values &&
          "messages" in thread.values &&
          Array.isArray(thread.values.messages) &&
          thread.values.messages.length > 0
        ) {
          const firstMessage = thread.values.messages[0];
          displayText = getContentString(firstMessage.content);
        }

        const isActive = thread.thread_id === currentThreadId;

        return (
          <div
            key={thread.thread_id}
            className="w-full px-2"
          >
            <div
              className={cn(
                "group flex w-full cursor-pointer items-center justify-between rounded-md px-2 py-2.5 transition-all duration-200",
                "hover:bg-gray-100 hover:shadow-sm",
                isActive && "bg-blue-50 font-medium text-blue-600 shadow-sm",
              )}
              onClick={() => onThreadClick(thread.thread_id)}
            >
              <span className="flex-1 truncate text-[14px]">{displayText}</span>
              <Dropdown
                menu={{
                  items: [
                    {
                      key: "delete",
                      label: "删除",
                      icon: <DeleteOutlined />,
                      danger: true,
                      onClick: (e) => {
                        e.domEvent.stopPropagation();
                        onDelete(thread.thread_id);
                      },
                    },
                  ],
                }}
                placement="bottomRight"
              >
                <button
                  className={cn(
                    "hidden transition-all duration-200 group-hover:flex",
                    "size-5 items-center justify-center rounded-md",
                    "hover:bg-white hover:shadow-sm",
                    "[&.ant-dropdown-open]:bg-accent [&.ant-dropdown-open]:flex",
                    isActive && "flex [&.ant-dropdown-open]:bg-white",
                  )}
                  onClick={(e) => e.stopPropagation()}
                  aria-label="更多操作"
                >
                  <MoreVertical className="size-4 text-gray-500" />
                </button>
              </Dropdown>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/**
 * ThreadListStreaming - 支持流式传输的线程列表
 *
 * 用于 Streaming SSR，可以逐步渲染线程列表
 */
export function ThreadListStreaming({
  threads,
  currentThreadId,
  onThreadClick,
  onDelete,
}: ThreadListProps) {
  return (
    <ThreadList
      threads={threads}
      currentThreadId={currentThreadId}
      onThreadClick={onThreadClick}
      onDelete={onDelete}
    />
  );
}
