"use client";

import { useState } from "react";
import { CheckIcon, CopyIcon } from "lucide-react";
import { TooltipIconButton } from "@/components/thread/tooltip-icon-button";

interface CodeCopyButtonProps {
  code: string;
}

/**
 * CodeCopyButton - Client Component
 *
 * 这是一个纯粹的客户端组件，负责代码复制功能。
 * 它从 MarkdownText 中拆分出来，保持主组件的关注点单一。
 */
export function CodeCopyButton({ code }: CodeCopyButtonProps) {
  const [isCopied, setIsCopied] = useState(false);

  const handleCopy = () => {
    if (!code || isCopied) return;

    navigator.clipboard.writeText(code).then(() => {
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 3000);
    });
  };

  return (
    <TooltipIconButton
      tooltip="复制代码"
      onClick={handleCopy}
    >
      {isCopied ? (
        <CheckIcon className="h-4 w-4" />
      ) : (
        <CopyIcon className="h-4 w-4" />
      )}
    </TooltipIconButton>
  );
}
