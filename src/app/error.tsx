"use client";

import { useEffect } from "react";
import { Button, Result } from "antd";
import { RefreshCw, Home } from "lucide-react";

/**
 * Error Boundary - Client Component
 *
 * 这个组件捕获路由内的所有错误，提供友好的错误界面。
 * 必须使用 "use client" 因为错误处理需要在客户端进行。
 */
export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // 记录错误到控制台或错误追踪服务
    console.error("[Error Boundary]", error);
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 p-4">
      <Result
        status="error"
        title="出错了"
        subTitle={
          <div className="text-gray-600">
            <p className="mb-2">抱歉，应用遇到了一个错误。</p>
            {error.message && (
              <p className="rounded bg-gray-100 p-2 font-mono text-sm text-gray-500">
                {error.message}
              </p>
            )}
            {error.digest && (
              <p className="mt-2 text-xs text-gray-400">
                错误 ID: {error.digest}
              </p>
            )}
          </div>
        }
        extra={[
          <Button
            key="retry"
            type="primary"
            icon={<RefreshCw className="h-4 w-4" />}
            onClick={reset}
          >
            重试
          </Button>,
          <Button
            key="home"
            icon={<Home className="h-4 w-4" />}
            onClick={() => (window.location.href = "/")}
          >
            返回首页
          </Button>,
        ]}
      />
    </div>
  );
}
