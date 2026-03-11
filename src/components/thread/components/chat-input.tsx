"use client";

import { FormEvent } from "react";
import { Button, Switch } from "antd";
import { Send } from "lucide-react";
import { ContentBlock } from "@langchain/core/messages";
import { ContentBlocksPreview } from "../ContentBlocksPreview";

interface ChatInputProps {
  input: string;
  setInput: (value: string) => void;
  contentBlocks: ContentBlock.Multimodal.Data[];
  removeBlock: (idx: number) => void;
  displayToolCalls: boolean;
  setDisplayToolCalls: (value: boolean) => void;
  isLoading: boolean;
  streamLoading: boolean;
  dragOver: boolean;
  handlePaste: (e: React.ClipboardEvent) => void;
  handleSubmit: (e: FormEvent) => void;
  onStop: () => void;
  dropRef: (node: HTMLElement | null) => void;
}

/**
 * ChatInput - 聊天输入组件
 *
 * 负责渲染输入框和发送按钮
 */
export function ChatInput({
  input,
  setInput,
  contentBlocks,
  removeBlock,
  displayToolCalls,
  setDisplayToolCalls,
  isLoading,
  streamLoading,
  dragOver,
  handlePaste,
  handleSubmit,
  onStop,
  dropRef,
}: ChatInputProps) {
  return (
    <div
      ref={dropRef}
      className={`relative z-10 mx-auto mb-8 w-full max-w-3xl rounded-2xl shadow-xs transition-all ${
        dragOver
          ? "border-primary border-2 border-dotted"
          : "border border-solid"
      }`}
    >
      <form className="mx-auto grid max-w-3xl grid-rows-[1fr_auto] gap-2">
        <ContentBlocksPreview
          blocks={contentBlocks}
          onRemove={removeBlock}
        />
        <textarea
          id="message-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onPaste={handlePaste}
          onKeyDown={(e) => {
            if (
              e.key === "Enter" &&
              !e.shiftKey &&
              !e.metaKey &&
              !e.nativeEvent.isComposing
            ) {
              e.preventDefault();
              const el = e.target as HTMLElement | undefined;
              const form = el?.closest("form");
              form?.requestSubmit();
            }
          }}
          placeholder="请输入你的问题..."
          className="field-sizing-content resize-none border-none bg-transparent p-3.5 pb-0 shadow-none ring-0 outline-none focus:ring-0 focus:outline-none"
        />

        <div className="flex items-center gap-6 p-2 pt-4">
          <div>
            <div className="flex items-center gap-2">
              <Switch
                id="render-tool-calls"
                checked={displayToolCalls}
                onChange={setDisplayToolCalls}
              />
              <label
                htmlFor="render-tool-calls"
                className="text-sm text-gray-600"
              >
                隐藏工具调用内容
              </label>
            </div>
          </div>
          {streamLoading ? (
            <Button
              key="stop"
              type="primary"
              onClick={onStop}
              className="ml-auto flex items-center justify-center rounded-full px-0 shadow-md transition-all"
            >
              <div className="size-4 bg-white" />
            </Button>
          ) : (
            <Button
              type="primary"
              className="ml-auto flex items-center justify-center rounded-full px-0 shadow-md transition-all"
              disabled={
                isLoading || (!input.trim() && contentBlocks.length === 0)
              }
              onClick={handleSubmit}
            >
              <Send className="size-4" />
            </Button>
          )}
        </div>
      </form>
    </div>
  );
}
