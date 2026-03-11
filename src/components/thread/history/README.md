# ThreadHistory 组件重构文档

## 概述

`ThreadHistory` 组件已重构为支持 **Streaming SSR** 的架构，将原有的单一组件拆分为多个职责单一的组件。

---

## 架构图

```
ThreadHistory 模块
│
├── Server Components
│   ├── ThreadHistoryServer      # 服务端数据获取
│   └── ThreadHistoryWithEnv     # 读取环境变量版本
│
├── Client Components
│   └── ThreadHistoryClient      # 客户端状态管理
│
├── UI Components
│   ├── ThreadList               # 线程列表展示
│   ├── ThreadSkeleton           # 骨架屏
│   ├── MobileDrawer             # 移动端抽屉
│   ├── ThreadHistoryHeader      # 侧边栏头部
│   └── NewChatButton            # 新建对话按钮
│
└── types.ts                     # TypeScript 类型定义
```

---

## Streaming SSR 实现

### 1. 服务端数据获取

```tsx
// thread-history-server.tsx
async function fetchThreads(apiUrl: string, assistantId: string): Promise<Thread[]> {
  const response = await fetch(`${apiUrl}/threads/search`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ... }),
    next: { revalidate: 30 }, // ISR 缓存30秒
  });
  return response.json();
}
```

### 2. Suspense + Streaming

```tsx
export function ThreadHistoryServer(props) {
  return (
    <Suspense fallback={<ThreadHistorySkeleton />}>
      <ThreadHistoryContent {...props} />
    </Suspense>
  );
}
```

### 3. 渐进式渲染

1. 服务端开始获取线程列表
2. 立即发送骨架屏 HTML 到客户端
3. 数据准备好后，流式传输真实内容
4. 客户端 React 水合后接管交互

---

## 使用方式

### 方式一：基础用法（客户端获取数据）

```tsx
import ThreadHistory from "@/components/thread/history";

export default function Page() {
  return <ThreadHistory />;
}
```

### 方式二：Streaming SSR（服务端预取）

```tsx
import { ThreadHistoryServer } from "@/components/thread/history";

export default function Page() {
  return (
    <ThreadHistoryServer
      apiUrl="http://localhost:2024"
      assistantId="agent"
      apiKey="optional-api-key"
    />
  );
}
```

### 方式三：自动读取环境变量

```tsx
import { ThreadHistoryWithEnv } from "@/components/thread/history";

// 自动读取 NEXT_PUBLIC_API_URL 和 NEXT_PUBLIC_ASSISTANT_ID
export default function Page() {
  return <ThreadHistoryWithEnv />;
}
```

---

## 组件详情

### ThreadHistoryServer

**类型**: Server Component

**职责**:

- 服务端获取线程列表
- 支持 ISR 缓存
- 流式传输数据

**Props**:

```ts
interface ThreadHistoryServerProps {
  apiUrl?: string; // LangGraph API URL
  assistantId?: string; // 助手/图形 ID
  apiKey?: string; // 可选 API Key
}
```

---

### ThreadHistoryClient

**类型**: Client Component

**职责**:

- 接收服务端数据或客户端获取
- 管理侧边栏展开/折叠状态
- 处理线程点击、删除交互
- 响应式布局（桌面端/移动端）

**Props**:

```ts
interface ThreadHistoryClientProps {
  initialThreads?: Thread[]; // 服务端预取的数据
}
```

---

### ThreadList

**类型**: Client Component (纯展示)

**职责**:

- 渲染线程列表
- 显示线程标题（提取自第一条消息）
- 高亮当前选中的线程
- 删除操作下拉菜单

**Props**:

```ts
interface ThreadListProps {
  threads: Thread[];
  currentThreadId: string | null;
  onThreadClick: (threadId: string) => void;
  onDelete: (threadId: string) => void;
}
```

---

## 性能优化

### 1. ISR 缓存

服务端数据支持 ISR（增量静态再生）：

```ts
next: {
  revalidate: 30;
} // 30秒重新验证
```

### 2. 骨架屏

Streaming SSR 期间显示骨架屏，提升感知性能：

- `ThreadSkeleton` - 线程列表骨架
- `ThreadHistorySkeleton` - 完整侧边栏骨架

### 3. 代码分割

组件按需加载，减少首屏 Bundle：

- MobileDrawer 仅在移动端渲染
- Dropdown 菜单懒加载

### 4. 水合优化

服务端数据和客户端状态无缝衔接：

```tsx
// 优先使用服务端数据
const threads = initialThreads?.length > 0 ? initialThreads : clientThreads;
```

---

## 文件结构

```
components/thread/history/
├── index.tsx                          # 入口文件，导出所有组件
├── types.ts                           # TypeScript 类型定义
├── README.md                          # 本文档
└── components/
    ├── thread-history-server.tsx      # 服务端组件
    ├── thread-history-client.tsx      # 客户端组件
    ├── thread-list.tsx                # 线程列表展示
    ├── thread-skeleton.tsx            # 骨架屏
    ├── mobile-drawer.tsx              # 移动端抽屉
    ├── thread-history-header.tsx      # 侧边栏头部
    └── new-chat-button.tsx            # 新建对话按钮
```

---

## 迁移指南

### 从旧版本迁移

旧代码：

```tsx
import ThreadHistory from "@/components/thread/history";

// 直接使用
<ThreadHistory />;
```

新代码（保持兼容）：

```tsx
import ThreadHistory from "@/components/thread/history";

// 同样的使用方式
<ThreadHistory />;
```

**默认导出保持不变**，向后兼容。

### 启用 Streaming SSR

如果想启用服务端预取：

```tsx
// page.tsx (Server Component)
import { ThreadHistoryWithEnv } from "@/components/thread/history";

export default function Page() {
  return (
    <div className="flex">
      <ThreadHistoryWithEnv />
      <main>{/* 主内容 */}</main>
    </div>
  );
}
```

---

## 未来优化方向

1. **虚拟滚动**: 当线程数量很大时使用 react-window
2. **无限滚动**: 分页加载历史记录
3. **搜索过滤**: 添加线程搜索功能
4. **批量操作**: 支持批量删除、归档
5. **实时同步**: WebSocket 推送新线程

---

## 注意事项

1. **Server Component 限制**: `ThreadHistoryServer` 不能访问浏览器 API
2. **环境变量**: `ThreadHistoryWithEnv` 只能在服务端读取环境变量
3. **Suspense 边界**: 确保父组件有合适的 Suspense 处理
4. **错误处理**: 服务端获取失败时返回空数组，不影响客户端渲染
