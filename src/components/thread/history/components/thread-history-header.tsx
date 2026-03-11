"use client";

import { Button } from "antd";
import { PanelRightOpen, PanelRightClose } from "lucide-react";

interface ThreadHistoryHeaderProps {
  chatHistoryOpen: boolean;
  onToggle: () => void;
}

/**
 * ThreadHistoryHeader - 历史记录侧边栏头部
 */
export function ThreadHistoryHeader({
  chatHistoryOpen,
  onToggle,
}: ThreadHistoryHeaderProps) {
  return (
    <div className="flex w-full items-center justify-between border-b border-gray-100 px-4 py-2">
      <h2 className="text-lg font-semibold tracking-tight text-gray-800">
        智能学习助手
      </h2>
      <Button
        type="text"
        classNames={{ icon: "flex items-center" }}
        icon={
          chatHistoryOpen ? (
            <PanelRightOpen className="size-5" />
          ) : (
            <PanelRightClose className="size-5" />
          )
        }
        onClick={onToggle}
        aria-label={chatHistoryOpen ? "收起侧边栏" : "展开侧边栏"}
      />
    </div>
  );
}
