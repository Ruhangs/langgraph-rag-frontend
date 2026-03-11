"use client";

import { useStreamContext } from "@/providers/Stream";
import { Message } from "@langchain/langgraph-sdk";
import { useState } from "react";
import { getContentString } from "@/components/thread/utils";
import { MultimodalPreview } from "@/components/thread/MultimodalPreview";
import { isBase64ContentBlock } from "@/lib/multimodal-utils";
import { Bubble, Actions } from "@ant-design/x";
import { EditOutlined } from "@ant-design/icons";

export function HumanMessage({
  message,
  isLoading,
}: {
  message: Message;
  isLoading: boolean;
}) {
  const thread = useStreamContext();
  const meta = thread.getMessagesMetadata(message);
  const parentCheckpoint = meta?.firstSeenState?.parent_checkpoint;

  const [editable, setEditable] = useState([
    false,
    { editing: false, okText: "确定", cancelText: "取消" },
  ]);
  const [value, setValue] = useState(message.content);

  const handleSubmitEdit = () => {
    setEditable([editable[0], { ...(editable[1] as any), editing: false }]);
    const newMessage: Message = { type: "human", content: value };
    thread.submit(
      { messages: [newMessage] },
      {
        checkpoint: parentCheckpoint,
        streamMode: ["values"],
        streamSubgraphs: true,
        streamResumable: true,
        optimisticValues: (prev) => {
          const values = meta?.firstSeenState?.values;
          if (!values) return prev;

          return {
            ...values,
            messages: [...(values.messages ?? []), newMessage],
          };
        },
      },
    );
  };

  return (
    <div>
      <Bubble
        content={value}
        contentRender={(content) => {
          return (
            <>
              {Array.isArray(content) && content.length > 0 && (
                <div className="flex flex-wrap items-end justify-end gap-2">
                  {content.reduce<React.ReactNode[]>((acc, block, idx) => {
                    if (isBase64ContentBlock(block)) {
                      acc.push(
                        <MultimodalPreview
                          key={idx}
                          block={block}
                          size="md"
                        />,
                      );
                    }
                    return acc;
                  }, [])}
                </div>
              )}
              {getContentString(content) ? (
                <p>{getContentString(content)}</p>
              ) : null}
            </>
          );
        }}
        editable={editable[1]}
        shape="corner"
        placement="end"
        footer={(content) => (
          <Actions
            fadeIn={true}
            items={[
              {
                key: "copy",
                label: "复制",
                actionRender: () => {
                  return <Actions.Copy text={getContentString(content)} />;
                },
              },
              {
                key: "edit",
                label: "编辑",
                icon: <EditOutlined />,
              },
            ]}
            onClick={({ key }) => {
              if (key === "edit") {
                setValue(value);
                setEditable([
                  editable[0],
                  { ...(editable[1] as any), editing: key === "edit" },
                ]);
              }
            }}
          />
        )}
        onEditCancel={() => setEditable([editable[0], false])}
        onEditConfirm={(val) => {
          setValue(val);
          handleSubmitEdit();
        }}
      />
    </div>
  );
}
