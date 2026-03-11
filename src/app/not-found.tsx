import Link from "next/link";
import { Button, Result } from "antd";
import { Home } from "lucide-react";

/**
 * Not Found Page - Server Component
 *
 * 当访问不存在的路由时显示。
 * 这是 Server Component，可以在这里进行服务端数据获取。
 */
export default function NotFound() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 p-4">
      <Result
        status="404"
        title="404"
        subTitle="抱歉，您访问的页面不存在。"
        extra={
          <Link href="/">
            <Button
              type="primary"
              icon={<Home className="h-4 w-4" />}
            >
              返回首页
            </Button>
          </Link>
        }
      />
    </div>
  );
}
