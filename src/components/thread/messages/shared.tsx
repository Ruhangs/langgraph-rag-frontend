"use client";

import { TooltipIconButton } from "../tooltip-icon-button";
import { AnimatePresence, motion } from "framer-motion";
import { useState } from "react";
import {
  CheckOutlined,
  CloseOutlined,
  CopyOutlined,
  EditOutlined,
  LeftOutlined,
  RightOutlined,
  SendOutlined,
  SyncOutlined,
} from "@ant-design/icons";
import { message, Button } from "antd";

function ContentCopyable({
  content,
  disabled,
}: {
  content: string;
  disabled: boolean;
}) {
  const [copied, setCopied] = useState(false);
  const [messageApi, contextHolder] = message.useMessage();
  const handleCopy = (e: React.MouseEvent<HTMLElement, MouseEvent>) => {
    e.stopPropagation();
    navigator.clipboard.writeText(content);
    setCopied(true);
    messageApi.success("复制成功");
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <>
      {contextHolder}
      <TooltipIconButton
        onClick={handleCopy}
        tooltip="复制内容"
        type="text"
        disabled={disabled}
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
                <CheckOutlined color="green" />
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
      ></TooltipIconButton>
    </>
  );
}

export function BranchSwitcher({
  branch,
  branchOptions,
  onSelect,
  isLoading,
}: {
  branch: string | undefined;
  branchOptions: string[] | undefined;
  onSelect: (branch: string) => void;
  isLoading: boolean;
}) {
  if (!branchOptions || !branch) return null;
  const index = branchOptions.indexOf(branch);

  return (
    <div className="flex items-center gap-2">
      <Button
        type="text"
        classNames={{ icon: "flex items-center" }}
        onClick={() => {
          const prevBranch = branchOptions[index - 1];
          if (!prevBranch) return;
          onSelect(prevBranch);
        }}
        disabled={isLoading}
        icon={<LeftOutlined />}
      ></Button>
      <span className="text-sm">
        {index + 1} / {branchOptions.length}
      </span>
      <Button
        type="text"
        classNames={{ icon: "flex items-center" }}
        onClick={() => {
          const nextBranch = branchOptions[index + 1];
          if (!nextBranch) return;
          onSelect(nextBranch);
        }}
        disabled={isLoading}
        icon={<RightOutlined />}
      ></Button>
    </div>
  );
}

export function CommandBar({
  content,
  isHumanMessage,
  isAiMessage,
  isEditing,
  setIsEditing,
  handleSubmitEdit,
  handleRegenerate,
  isLoading,
}: {
  content: string;
  isHumanMessage?: boolean;
  isAiMessage?: boolean;
  isEditing?: boolean;
  setIsEditing?: React.Dispatch<React.SetStateAction<boolean>>;
  handleSubmitEdit?: () => void;
  handleRegenerate?: () => void;
  isLoading: boolean;
}) {
  if (isHumanMessage && isAiMessage) {
    throw new Error(
      "AiMessage或HumanMessage只能设置其中一个为true，不能同时设置。",
    );
  }

  if (!isHumanMessage && !isAiMessage) {
    throw new Error("HumanMessage和AiMessage中的一个必须设置为true。");
  }

  if (
    isHumanMessage &&
    (isEditing === undefined ||
      setIsEditing === undefined ||
      handleSubmitEdit === undefined)
  ) {
    throw new Error(
      "如果HumanMessage为true，则必须设置isEditing、setIsEditing和handleSubmitEdit的所有值。",
    );
  }

  const showEdit =
    isHumanMessage &&
    isEditing !== undefined &&
    !!setIsEditing &&
    !!handleSubmitEdit;

  if (isHumanMessage && isEditing && !!setIsEditing && !!handleSubmitEdit) {
    return (
      <div className="flex items-center gap-2">
        <TooltipIconButton
          disabled={isLoading}
          tooltip="取消编辑"
          type="text"
          onClick={() => {
            setIsEditing(false);
          }}
          icon={<CloseOutlined />}
        ></TooltipIconButton>
        <TooltipIconButton
          disabled={isLoading}
          tooltip="提交"
          type="text"
          onClick={handleSubmitEdit}
          icon={<SendOutlined />}
        ></TooltipIconButton>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <ContentCopyable
        content={content}
        disabled={isLoading}
      />
      {isAiMessage && !!handleRegenerate && (
        <TooltipIconButton
          disabled={isLoading}
          tooltip="刷新"
          type="text"
          onClick={handleRegenerate}
          icon={<SyncOutlined />}
        ></TooltipIconButton>
      )}
      {showEdit && (
        <TooltipIconButton
          disabled={isLoading}
          tooltip="编辑"
          type="text"
          onClick={() => {
            setIsEditing?.(true);
          }}
          icon={<EditOutlined />}
        ></TooltipIconButton>
      )}
    </div>
  );
}
