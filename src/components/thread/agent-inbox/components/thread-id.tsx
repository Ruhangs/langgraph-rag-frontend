"use client";

import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { TooltipIconButton } from "../../tooltip-icon-button";
import { CheckOutlined, CopyOutlined } from "@ant-design/icons";
import { Tooltip } from "antd";

export function ThreadIdTooltip({ threadId }: { threadId: string }) {
  const firstThreeChars = threadId.slice(0, 3);
  const lastThreeChars = threadId.slice(-3);

  return (
    <Tooltip title={<ThreadIdCopyable threadId={threadId} />}>
      <p className="cursor-pointer rounded-md bg-gray-100 px-1 py-[2px] font-mono text-[10px] leading-[12px] tracking-tighter">
        {firstThreeChars}...{lastThreeChars}
      </p>
    </Tooltip>
  );
}

export function ThreadIdCopyable({
  threadId,
  showUUID = false,
}: {
  threadId: string;
  showUUID?: boolean;
}) {
  const [copied, setCopied] = React.useState(false);

  const handleCopy = (e: React.MouseEvent<HTMLElement, MouseEvent>) => {
    e.stopPropagation();
    navigator.clipboard.writeText(threadId);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <TooltipIconButton
      onClick={handleCopy}
      variant="outlined"
      tooltip="复制Thread ID"
      side="right"
      iconPlacement="end"
      icon={
        <AnimatePresence
          mode="wait"
          initial={false}
        >
          {copied ? (
            <motion.div
              key="check"
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              transition={{ duration: 0.15 }}
            >
              <CheckOutlined />
            </motion.div>
          ) : (
            <motion.div
              key="copy"
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              transition={{ duration: 0.15 }}
            >
              <CopyOutlined />
            </motion.div>
          )}
        </AnimatePresence>
      }
      className="w-fit"
    >
      {showUUID ? threadId : ""}
    </TooltipIconButton>
  );
}
