"use client";

import { Button } from "antd";
import { MessageSquarePlus, MessageCircleDashed } from "lucide-react";
import { TooltipIconButton } from "../../tooltip-icon-button";

interface NewChatButtonProps {
  onNewChat: () => void;
}

/**
 * NewChatButton - 新建对话按钮组
 */
export function NewChatButton({ onNewChat }: NewChatButtonProps) {
  return (
    <div className="flex w-full items-center gap-2">
      <Button
        type="primary"
        className="flex-1"
        classNames={{ icon: "flex items-cneter" }}
        onClick={onNewChat}
        icon={<MessageSquarePlus className="size-5" />}
      >
        新对话
      </Button>
      {/* <TooltipIconButton
        tooltip="临时会话"
        side="right"
        onClick={onNewChat}
        className="h-10 w-10"
        icon={<MessageCircleDashed className="size-5" />}
      ></TooltipIconButton> */}
    </div>
  );
}
