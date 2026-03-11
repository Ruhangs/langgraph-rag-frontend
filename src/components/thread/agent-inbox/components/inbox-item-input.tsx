"use client";

import React from "react";
import { DecisionWithEdits, SubmitType, HITLRequest } from "../types";
import { MarkdownText } from "../../markdown-text";
import { haveArgsChanged, prettifyText } from "../utils";
import { toast } from "sonner";
import { Select, Button, Input, Form, InputNumber, Divider } from "antd";
import { UndoOutlined } from "@ant-design/icons";
import { isArray } from "lodash";
const { TextArea } = Input;
const { Item } = Form;
// 表单重置按钮
function ResetButton({ handleReset }: { handleReset: () => void }) {
  return (
    <Button
      onClick={handleReset}
      className="flex items-center justify-center gap-2 text-gray-500 hover:text-red-500"
      classNames={{ icon: "flex items-center" }}
      icon={<UndoOutlined />}
    >
      <span>重置</span>
    </Button>
  );
}

// 参数渲染
function ArgsRenderer({ args }: { args: Record<string, unknown> }) {
  return (
    <div className="flex w-full flex-col items-start gap-6">
      {Object.entries(args).map(([key, value]) => {
        const stringValue =
          typeof value === "string" || typeof value === "number"
            ? value.toString()
            : JSON.stringify(value, null);

        return (
          <div
            key={`args-${key}`}
            className="flex flex-col items-start gap-1"
          >
            <p className="text-sm leading-4.5 text-wrap text-gray-600">
              {prettifyText(key)}
            </p>
            <span className="w-full max-w-full rounded-xl bg-zinc-100 p-3 text-[13px] leading-4.5 text-black">
              <MarkdownText>{stringValue}</MarkdownText>
            </span>
          </div>
        );
      })}
    </div>
  );
}

interface InboxItemInputProps {
  interruptValue: HITLRequest;
  humanResponse: DecisionWithEdits[];
  supportsMultipleMethods: boolean;
  approveAllowed: boolean;
  hasEdited: boolean;
  hasAddedResponse: boolean;
  initialValues: Record<string, string>;
  isLoading: boolean;
  selectedSubmitType: SubmitType | undefined;

  setHumanResponse: React.Dispatch<React.SetStateAction<DecisionWithEdits[]>>;
  setSelectedSubmitType: React.Dispatch<
    React.SetStateAction<SubmitType | undefined>
  >;
  setHasAddedResponse: React.Dispatch<React.SetStateAction<boolean>>;
  setHasEdited: React.Dispatch<React.SetStateAction<boolean>>;

  handleSubmit: (
    e: React.MouseEvent<HTMLElement, MouseEvent> | React.KeyboardEvent,
  ) => Promise<void> | void;
}

function ApproveOnly({
  isLoading,
  actionRequestArgs,
  handleSubmit,
}: {
  isLoading: boolean;
  actionRequestArgs: Record<string, unknown>;
  handleSubmit: (
    e: React.MouseEvent<HTMLElement, MouseEvent> | React.KeyboardEvent,
  ) => Promise<void> | void;
}) {
  return (
    <div className="flex w-full flex-col items-start gap-4 rounded-lg border border-gray-300 p-6">
      {Object.keys(actionRequestArgs).length > 0 && (
        <ArgsRenderer args={actionRequestArgs} />
      )}
      <Button
        type="primary"
        disabled={isLoading}
        onClick={handleSubmit}
        className="w-full"
      >
        允许执行
      </Button>
    </div>
  );
}

function EditActionCard({
  humanResponse,
  isLoading,
  initialValues,
  onEditChange,
  handleSubmit,
  actionArgs,
}: {
  humanResponse: DecisionWithEdits[];
  isLoading: boolean;
  initialValues: Record<string, string>;
  actionArgs: Record<string, unknown>;
  onEditChange: (
    text: string | string[],
    response: DecisionWithEdits,
    key: string | string[],
  ) => void;
  handleSubmit: (
    e: React.MouseEvent<HTMLElement, MouseEvent> | React.KeyboardEvent,
  ) => Promise<void> | void;
}) {
  const [form] = Form.useForm();
  const defaultRows = React.useRef<Record<string, number>>({});
  const editResponse = humanResponse.find(
    (response) => response.type === "edit",
  );
  const approveResponse = humanResponse.find(
    (response) => response.type === "approve",
  );

  if (
    !editResponse ||
    editResponse.type !== "edit" ||
    typeof editResponse.edited_action !== "object" ||
    !editResponse.edited_action
  ) {
    if (approveResponse) {
      return (
        <ApproveOnly
          actionRequestArgs={actionArgs}
          isLoading={isLoading}
          handleSubmit={handleSubmit}
        />
      );
    }
    return null;
  }

  const header = editResponse.acceptAllowed ? "编辑/允许操作" : "编辑表单";
  const buttonText =
    editResponse.acceptAllowed && !editResponse.editsMade ? "允许" : "提交";

  const handleReset = () => {
    if (!editResponse.edited_action?.args) {
      return;
    }

    const keysToReset: string[] = [];
    const valuesToReset: string[] = [];
    Object.entries(initialValues).forEach(([key, value]) => {
      if (key in editResponse.edited_action.args) {
        const stringValue =
          typeof value === "string" || typeof value === "number"
            ? value.toString()
            : JSON.stringify(value, null);
        keysToReset.push(key);
        valuesToReset.push(stringValue);
      }
    });

    if (keysToReset.length > 0 && valuesToReset.length > 0) {
      onEditChange(valuesToReset, editResponse, keysToReset);
    }
  };

  const handleKeyDown = (event: React.KeyboardEvent) => {
    if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
      event.preventDefault();
      handleSubmit(event);
    }
  };

  const renderFormItemByValueType = (obj: Record<string, any>, key: string) => {
    switch (obj.type) {
      case "string":
        if (defaultRows.current[key] === undefined) {
          defaultRows.current[key] = !obj.value.toString().length
            ? 2
            : Math.max(obj.value.toString().length / 30, 7);
        }
        return (
          <TextArea
            disabled={isLoading}
            className="h-full w-full max-w-full"
            value={obj.value}
            onChange={(event: any) =>
              onEditChange(event.target.value, editResponse, key)
            }
            onKeyDown={handleKeyDown}
            rows={defaultRows.current[key] || 2}
          />
        );
      case "number":
        return (
          <InputNumber
            placeholder="请输入数字"
            defaultValue={3}
          />
        );
      case "array":
        return (
          <Select
            mode="multiple"
            allowClear
            style={{ width: "100%" }}
            placeholder={obj.message}
            onChange={(values) => {
              onEditChange(values, editResponse, key);
            }}
            options={obj.option}
          />
        );
      default:
        return <Input placeholder="请输入" />;
    }
  };

  return (
    <div className="flex w-full min-w-full flex-col items-start gap-4 rounded-lg border border-gray-300 p-6">
      <div className="flex w-full items-center justify-between">
        <p className="text-base font-semibold text-black">{header}</p>
        <ResetButton handleReset={handleReset} />
      </div>
      <Form
        layout="vertical"
        form={form}
        initialValues={editResponse.edited_action.args}
        autoComplete="off"
        className="w-full"
      >
        {Object.entries(editResponse.edited_action.args).map(
          ([key, value], idx) => {
            return (
              <Item
                label={prettifyText(value.label || "")}
                name={prettifyText(key)}
                key={`allow-edit-args--${key}-${idx}`}
                rules={[{ required: value.required, message: value.message }]}
              >
                {renderFormItemByValueType(value as Record<string, any>, key)}
              </Item>
            );
          },
        )}
      </Form>

      <div className="flex w-full items-center justify-end gap-2">
        <Button
          type="primary"
          disabled={isLoading}
          onClick={handleSubmit}
        >
          {buttonText}
        </Button>
      </div>
    </div>
  );
}
const EditAndApprove = React.memo(EditActionCard);

function RejectActionCard({
  humanResponse,
  isLoading,
  onChange,
  handleSubmit,
  showArgs,
  actionArgs,
}: {
  humanResponse: DecisionWithEdits[];
  isLoading: boolean;
  onChange: (value: string, response: DecisionWithEdits) => void;
  handleSubmit: (
    e: React.MouseEvent<HTMLElement, MouseEvent> | React.KeyboardEvent,
  ) => Promise<void> | void;
  showArgs: boolean;
  actionArgs: Record<string, unknown>;
}) {
  const rejectResponse = humanResponse.find(
    (response) => response.type === "reject",
  );

  if (!rejectResponse) {
    return null;
  }

  const handleKeyDown = (event: React.KeyboardEvent) => {
    if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
      event.preventDefault();
      handleSubmit(event);
    }
  };

  return (
    <div className="flex w-full max-w-full flex-col items-start gap-4 rounded-xl border border-gray-300 p-6">
      <div className="flex w-full items-center justify-between">
        <p className="text-base font-semibold text-black">Reject</p>
        <ResetButton handleReset={() => onChange("", rejectResponse)} />
      </div>

      {showArgs && <ArgsRenderer args={actionArgs} />}

      <div className="flex w-full flex-col items-start gap-1.5">
        <p className="min-w-fit text-sm font-medium">反馈原因</p>
        <TextArea
          disabled={isLoading}
          className="w-full max-w-full"
          value={rejectResponse.message ?? ""}
          onChange={(event) => onChange(event.target.value, rejectResponse)}
          onKeyDown={handleKeyDown}
          rows={4}
          placeholder="Share feedback with the agent..."
        />
      </div>

      <div className="flex w-full items-center justify-end gap-2">
        <Button
          type="primary"
          disabled={isLoading}
          onClick={handleSubmit}
        >
          拒绝
        </Button>
      </div>
    </div>
  );
}
const RejectCard = React.memo(RejectActionCard);

export function InboxItemInput({
  interruptValue,
  humanResponse,
  approveAllowed,
  hasEdited,
  hasAddedResponse,
  initialValues,
  isLoading,
  supportsMultipleMethods,
  selectedSubmitType,
  setHumanResponse,
  setSelectedSubmitType,
  setHasAddedResponse,
  setHasEdited,
  handleSubmit,
}: InboxItemInputProps) {
  const allowedDecisions =
    interruptValue.review_configs?.[0]?.allowed_decisions ?? [];
  const actionRequest = interruptValue.action_requests?.[0];
  const actionArgs = actionRequest?.args ?? {};
  const isEditAllowed = allowedDecisions.includes("edit");
  const isRejectAllowed = allowedDecisions.includes("reject");
  const hasArgs = Object.keys(actionArgs).length > 0;
  const showArgsInReject =
    hasArgs && !isEditAllowed && !approveAllowed && isRejectAllowed;
  const showArgsOutsideCards =
    hasArgs && !showArgsInReject && !isEditAllowed && !approveAllowed;

  const onEditChange = (
    change: string | string[],
    response: DecisionWithEdits,
    key: string | string[],
  ) => {
    // if (
    //   (Array.isArray(change) && !Array.isArray(key)) ||
    //   (!Array.isArray(change) && Array.isArray(key))
    // ) {
    //   toast.error("Error", {
    //     description: "无法更新已编辑的值。",
    //     richColors: true,
    //     closeButton: true,
    //   });
    //   return;
    // }
    let valuesChanged = true;
    if (response.type === "edit" && response.edited_action) {
      const updatedArgs = { ...(response.edited_action.args || {}) };

      if (Array.isArray(change) && Array.isArray(key)) {
        change.forEach((value, index) => {
          if (index < key.length) {
            updatedArgs[key[index]].value = value;
          }
        });
      } else {
        updatedArgs[key as string].value = change as string;
      }

      valuesChanged = haveArgsChanged(updatedArgs, initialValues);
    }

    if (!valuesChanged) {
      setHasEdited(false);
      if (approveAllowed) {
        setSelectedSubmitType("approve");
      } else if (hasAddedResponse) {
        setSelectedSubmitType("reject");
      }
    } else {
      setSelectedSubmitType("edit");
      setHasEdited(true);
    }

    setHumanResponse((prev) => {
      if (response.type !== "edit" || !response.edited_action) {
        console.error("编辑的响应类型不匹配", response.type);
        return prev;
      }

      const newArgs =
        Array.isArray(change) && Array.isArray(key)
          ? {
              ...response.edited_action.args,
              ...Object.fromEntries(
                key.map((k, index) => [
                  k,
                  {
                    ...response.edited_action.args[k as string],
                    value: change[index],
                  },
                ]),
              ),
            }
          : {
              ...response.edited_action.args,
              [key as string]: {
                ...response.edited_action.args[key as string],
                value: change,
              },
            };

      const newEdit: DecisionWithEdits = {
        type: "edit",
        edited_action: {
          name: response.edited_action.name,
          args: newArgs,
        },
      };

      return prev.map((existing) => {
        if (existing.type !== "edit") {
          return existing;
        }

        if (existing.acceptAllowed) {
          return {
            ...newEdit,
            acceptAllowed: true,
            editsMade: valuesChanged,
          };
        }

        return newEdit;
      });
    });
  };

  const onRejectChange = (change: string, response: DecisionWithEdits) => {
    if (response.type !== "reject") {
      console.error("Mismatched response type for rejection");
      return;
    }

    const trimmed = change.trim();
    setHasAddedResponse(!!trimmed);

    if (!trimmed) {
      if (hasEdited) {
        setSelectedSubmitType("edit");
      } else if (approveAllowed) {
        setSelectedSubmitType("approve");
      }
    } else {
      setSelectedSubmitType("reject");
    }

    setHumanResponse((prev) =>
      prev.map((existing) =>
        existing.type === "reject"
          ? { type: "reject", message: change }
          : existing,
      ),
    );
  };

  return (
    <div className="flex w-full max-w-full flex-col items-start justify-start gap-2">
      {showArgsOutsideCards && <ArgsRenderer args={actionArgs} />}

      <div className="flex w-full flex-col items-stretch gap-2">
        <EditAndApprove
          humanResponse={humanResponse}
          isLoading={isLoading}
          initialValues={initialValues}
          actionArgs={actionArgs}
          onEditChange={onEditChange}
          handleSubmit={handleSubmit}
        />

        {supportsMultipleMethods ? (
          <div className="mx-auto mt-3 flex items-center gap-3">
            <Divider className="w-full" />
            <p className="text-sm text-gray-500">或者</p>
            <Divider className="w-full" />
          </div>
        ) : null}

        <RejectCard
          humanResponse={humanResponse}
          isLoading={isLoading}
          showArgs={showArgsInReject}
          actionArgs={actionArgs}
          onChange={onRejectChange}
          handleSubmit={handleSubmit}
        />

        {isLoading && <p className="text-sm text-gray-600">提交表单中...</p>}
        {selectedSubmitType && supportsMultipleMethods && (
          <p className="text-xs text-gray-500">
            Currently selected: {prettifyText(selectedSubmitType)}
          </p>
        )}
      </div>
    </div>
  );
}
