# 每日学习 PWA — 项目交接文档

> 最后更新：2026-07-13

---

## 1. 项目目标

构建一个**手机优先（Mobile First）的极简学习管理 PWA**。核心理念：不追求功能多，追求每天都愿意打开使用。

- 无需登录、无需后端，数据完全存储在浏览器 LocalStorage
- 可添加到手机桌面（PWA standalone 模式）
- 中文界面、亮色主题、大字体大按钮、单手操作友好

---

## 2. 当前已有功能

### 2.1 今日待办（CRUD）

| 操作 | 实现 |
|------|------|
| 添加 | 输入框 + 日期选择（今天 / 明天），支持提前创建第二天的任务 |
| 编辑 | 点击任务标题进入内联编辑模式，回车保存，Esc 取消 |
| 删除 | 垃圾桶按钮 → 确认对话框 → 删除 |
| 完成/取消 | 点击左侧圆圈切换完成状态 |

### 2.2 学习计时器

- **▶ 开始学习**：点击 ▶ 按钮，写入 `lms_active_timer`（LocalStorage），按钮变为红色
- **⏹ 结束学习**：点击 ⏹ 按钮，计算 `duration = Date.now() - startTime`，写入 `todo.records[]`，自动勾选完成
- **计时持久化**：页面刷新后从 LocalStorage 恢复计时器状态，继续走秒
- **多段学习**：同一任务可多次开始/停止，累计多条 records
- **实时显示**：每秒更新当前学习时长和今日总时长
- **完成待办无开始按钮**：已完成的待办不显示 ▶ 按钮，需要重新学习时可先取消完成

### 2.3 今日页面（首页）

- 日期 + 星期 + 时段问候语（早上好 / 下午好 / 晚上好…）
- 统计卡片：已完成数量、总学习时长（实时）、距明天倒计时
- 待办列表：勾选框 + 标题 + 学习时长 + 计时按钮 + 删除按钮
- 导航切换：📋 今日 / 📁 历史

### 2.4 结束今天 + 总结页面

- 底部固定「🏁 结束今天」按钮
- 弹出总结页（从底部滑入）：
  - SVG 圆形完成率进度环
  - 总学习时长 + 完成任务数
  - 每个任务的横向比例条
  - 时间轴（按时间排列的学习记录：几点到几点学了什么）
  - 自由文本输入框（今日总结/感悟）
- 「💾 保存今天」→ 归档数据 → 显示"今天已结束"页面
- 「取消保存，回到今天」→ 灰色小字按钮，确认后撤销归档，恢复今日编辑状态

### 2.5 数据导出 / 导入

- **📤 导出数据**：历史页底部按钮，将全部学习数据下载为 JSON 文件
- **📥 导入数据**：选择 JSON 文件导入，覆盖当前数据（操作前有确认对话框）
- 导出格式含 `app` / `exportedAt` / `version` 元信息，便于识别

### 2.6 数据归档与历史

- 保存后当天数据写入 `lms_data.days[date]`，设置 `archivedAt`
- 已结束的今天显示只读结束页（🎉 今天已经结束，好好休息）
- 历史页按日期倒序展示所有归档天，点击展开当天详情

### 2.7 PWA 支持

- `manifest.json`：standalone 模式、竖屏锁定、SVG 图标
- Service Worker（`sw.js`）：
  - **index.html**：网络优先策略，始终尝试获取最新版本
  - **静态资源**（manifest 等）：缓存优先，后台更新
  - 部署时修改 `CACHE_VERSION` 即可强制所有客户端刷新
- 添加到手机桌面后以独立应用形式打开

---

## 3. 项目文件结构

```
learning-pwa/
├── index.html              # 主应用（HTML + CSS + JS 全部内联，约 56KB）
├── manifest.json           # PWA 清单（standalone、图标、主题色）
├── sw.js                   # Service Worker（离线缓存）
├── http-server.ps1         # [推荐] 本地 HTTP 服务器（独立 pwsh 进程）
├── start-server.ps1        # [已过时] 旧版启动脚本（serveo SSH 隧道，有广告页问题）
└── PROJECT_CONTEXT.md      # 本文档
```

### 3.1 index.html 内部结构

| 模块 | 行号范围（约） | 说明 |
|------|---------------|------|
| CSS 变量 | `:root` | 设计 Token：颜色、间距、圆角、字体、阴影 |
| 基础样式 | reset + body | 移动优先、安全区域适配 |
| 页面容器 | `.page` | 四个页面区域，CSS `display` 切换 |
| 统计卡片 | `.stats-card` | 三栏布局（完成数 / 学习时长 / 倒计时） |
| 待办列表 | `.todo-item` | 卡片式布局，44px+ 触控区域 |
| 计时器按钮 | `.btn-timer` | 脉冲动画（学习进行中） |
| 总结页 | `#page-summary` | 固定定位 overlay，底部滑入 |
| 对话框 | `.dialog-overlay` | 确认/删除弹窗 |
| Toast | `.toast` | 顶部浮动提示 |
| JavaScript | `<script>` | 完整应用逻辑（约 750 行） |

### 3.2 JS 模块划分

```
工具函数
├── todayISO() / nowISO() / uuid()
├── formatDuration() / formatTime() / formatClock()
├── parseISODate() / getWeekday() / formatDateCN()
├── getGreeting() / msUntilMidnight()
└── getTomorrowISO()

数据层 (Store)
├── load() — 从 localStorage 读取 lms_data 和 lms_active_timer
├── persist() / persistTimer() — 写入 localStorage
├── getDay() / getToday() / getTodos() — 日期维度查询
├── addTodo() / updateTodo() / deleteTodo() / findTodo()
├── startTimer() / stopTimer() / clearTimer() — 计时器状态机
├── getTotalTime() / getCompletedStats() — 统计计算
├── isTodayEnded() / archiveDay() / getArchivedDays()
└── startInterval() — 每秒 UI 刷新

UI 渲染
├── renderToday() / updateStats() / updateCountdown()
├── renderTodoList() / renderTodoItem() — 待办列表 HTML 生成
├── renderSummary() — 总结页面（完成环、任务明细、时间轴）
└── renderArchive() — 历史列表

事件处理（通过 #app-root 事件委托）
├── handleAddTodo() / handleToggleTodo() / handleEditTodo()
├── handleStartTimer() / handleStopTimer() / handleDeleteTodo()
├── handleEndDay() / handleSaveDay() / handleSummaryBack()
└── handleToggleArchiveDetail()

页面路由
├── navigate(page) — hash 路由：today / summary / archive / ended
└── showDialog() / showToast() — 通用 UI 组件

初始化
├── Service Worker 注册
├── PWA install prompt 捕获
└── Store.load() → 恢复计时器 → renderToday()
```

---

## 4. 数据模型

### 4.1 LocalStorage 结构

**Key: `lms_data`**（主数据）
```json
{
  "version": 1,
  "days": {
    "2026-07-13": {
      "date": "2026-07-13",
      "todos": [
        {
          "id": "uuid-string",
          "title": "学习 React 基础",
          "date": "2026-07-13",
          "completed": false,
          "completedAt": null,
          "order": 0,
          "records": [
            {
              "id": "uuid-string",
              "startTime": "2026-07-13T01:30:00.000Z",
              "endTime": "2026-07-13T02:15:00.000Z",
              "duration": 2700000
            }
          ]
        }
      ],
      "summary": "今天学到了...",
      "archivedAt": null
    }
  }
}
```

**Key: `lms_active_timer`**（活跃计时器，独立存储以支持崩溃恢复）
```json
{
  "todoId": "uuid-string",
  "startTime": "2026-07-13T02:30:00.000Z"
}
```

### 4.2 关键设计决策

- **日期键值使用本地时间 `YYYY-MM-DD`**：`todayISO()` 基于本地 `Date` 构造，而非 `toISOString()`（UTC），避免中国时区（UTC+8）凌晨时日期错位
- **Todo 归属日期**：每个 todo 记录 `date` 字段，支持创建明天的待办
- **Records 嵌入 todos**：每个 todo 拥有自己的学习记录数组，便于按任务查询时长
- **归档标记**：`day.archivedAt !== null` 表示该天已结束，不可再修改

---

## 5. 已解决的问题

### 5.1 日期时区 Bug（已修复）
- **问题**：`todayISO()` 使用 `toISOString().slice(0,10)` 返回 UTC 日期，在 UTC+8 时区凌晨 0:00-7:59 会错误地显示前一天日期
- **修复**：改用 `new Date()` 的 `getFullYear() / getMonth() / getDate()` 本地时间构造
- **关联修复**：`getTomorrowISO()`、`getWeekday()`、`formatDateCN()` 同步修复为本地时间

### 5.2 公网隧道 HTTP 400 错误（已修复）
- **问题**：手机访问隧道 URL 时返回 `Bad Request - Invalid Hostname` 或 `ERR_HTTP_RESPONSE_CODE_FAILURE`
- **根因**：
  1. `.NET HttpListener` 只注册了 `http://localhost:8080/`，SSH 隧道转发到 `127.0.0.1:8080` 时 Windows http.sys 以主机名不匹配拒绝请求
  2. `serveo.net` 免费版对浏览器请求注入广告/警告页（返回 2868 字节的广告页而非 56206 字节的应用），移动端 Chrome 将其视为错误
- **修复**：
  1. `http-server.ps1` 同时注册 `localhost:8080` 和 `127.0.0.1:8080` 两个前缀
  2. 隧道方案从 serveo.net / localhost.run 切换到 **Cloudflare Tunnel**（cloudflared），无广告页、无中间拦截

### 5.3 HTTP 服务进程频繁被杀（已修复）
- **问题**：使用 PowerShell Job 运行 HTTP 服务器，每次执行新命令时 Job 随 pwsh 会话丢失
- **修复**：改为 `Start-Process pwsh -File http-server.ps1` 启动独立进程，与当前会话解耦

---

## 6. 当前存在的 Bug / 局限

### 6.1 已知 Bug

| # | 描述 | 严重性 | 状态 |
|---|------|--------|------|
| 1 | `start-server.ps1` 已过时，仍使用 serveo.net SSH 隧道，且 HTTP 服务器只绑定了 `localhost`（缺少 `127.0.0.1`） | 中 | ✅ 已修复 (2026-07-13) |
| 2 | `handleSaveDay()` 中 `date === todayISO()` 的 if/else 两个分支代码完全相同 | 低 | ✅ 已修复 (2026-07-13) |
| 3 | 查看非今日的历史日期时，「结束今天」按钮仍可见可点击，会重复归档旧数据 | 中 | ✅ 已修复 (2026-07-13) |
| 4 | 明日倒计时仅在计时器运行时刷新，无活跃计时器时静止 | 中 | ✅ 已修复 (2026-07-13) |
| 5 | `handleDeleteTodo()` 中计时器在用户确认删除前就被清除，取消后计时器丢失 | 中 | ✅ 已修复 (2026-07-15) |
| 6 | Service Worker 缓存版本号硬编码 + cache-first 策略导致部署后用户看到旧版本 | 中 | ✅ 已修复 (2026-07-15) |
| 7 | Service Worker 缓存列表不包含 `http-server.ps1` 等辅助文件 | 低 | 无需修复 — 部署后这些文件不存在于生产环境 |
| 8 | localStorage 写入无 try-catch 保护，若配额满（5-10MB）则静默失败 | 低 | 待修复 |
| 9 | 一秒刷新间隔（`setInterval` 每秒）在页面后台时仍运行，有轻微性能开销 | 低 | 待修复 |

### 6.2 设计局限（非 Bug）

| # | 描述 |
|---|------|
| 1 | 无暂停计时功能 — 只有开始/结束，结束即自动完成。如需暂停只能先结束再重新开始 |
| 2 | 时长不足 5 秒的学习记录会被丢弃（`stopTimer()` 中 `duration < 5000` 过滤） |
| 3 | ~~仅支持今天和明天两个日期添加待办，不支持选择更远的日期~~ ✅ 已支持自定义日期 |
| 4 | 无数据导出/导入功能 |
| 5 | 无跨设备同步 |
| 6 | PWA 安装需要 HTTPS 或 localhost，公网隧道（Cloudflare）提供 HTTPS，手机访问后 Chrome 会自动提示"添加到主屏幕" |

---

## 7. 下一步开发计划

### 7.1 短期（V1.1）

- [x] 修复 Bug #1：重写 `start-server.ps1`，使用 cloudflared + 独立 HTTP 进程
- [x] 修复 Bug #3：非今日页面隐藏「结束今天」按钮
- [x] 修复 Bug #2：`handleSaveDay()` if/else 两分支冗余
- [x] 修复：明日倒计时动态刷新
- [x] 支持自定义日期选择（不仅是今天/明天，可以是任意未来日期）
- [x] 数据导出/导入（JSON 文件下载/上传）
- [x] 修复 Bug #5：`handleDeleteTodo()` 计时器丢失
- [x] 修复 Bug #6：Service Worker 缓存版本策略
- [ ] 添加 `visibilitychange` 事件处理，后台时降低刷新频率
- [ ] 部署到 Cloudflare Pages

### 7.2 中期（V1.2）

- [ ] 数据导出/导入（JSON 文件下载/上传）
- [ ] 周统计 / 月统计页面
- [ ] 待办拖拽排序
- [ ] 学习目标设置（每日最低学习时长）
- [ ] 桌面通知（计时器进行中提醒）

### 7.3 长期（V2.0）

- [ ] 暗色模式支持
- [ ] 多语言（中/英切换）
- [ ] 数据可视化（周热力图、学习趋势折线图）
- [ ] 番茄钟模式
- [ ] 可选的后端同步（WebDAV / GitHub Gist）

---

## 8. 启动方式

### 8.1 本地开发（仅本机浏览器访问）

```powershell
# 启动 HTTP 服务器
Start-Process pwsh -ArgumentList "-NoProfile", "-WindowStyle", "Hidden", "-File", "C:\Users\Lenovo\learning-pwa\http-server.ps1"

# 浏览器打开 http://localhost:8080
```

### 8.2 手机访问（公网隧道）

```powershell
# 步骤 1：启动本地 HTTP 服务器
Start-Process pwsh -ArgumentList "-NoProfile", "-WindowStyle", "Hidden", "-File", "C:\Users\Lenovo\learning-pwa\http-server.ps1"

# 步骤 2：验证本地服务
Invoke-WebRequest "http://127.0.0.1:8080/index.html" -UseBasicParsing
# 应返回 200 (56206 bytes)

# 步骤 3：启动 Cloudflare 公网隧道
& "C:\Program Files (x86)\cloudflared\cloudflared.exe" tunnel --url http://127.0.0.1:8080 --no-autoupdate
```

步骤 3 会在终端打印一个 `https://xxxx.trycloudflare.com` 地址。在手机浏览器打开即可。

**注意**：每次运行 `cloudflared` 会分配新的随机域名。停止后旧域名立即失效。

### 8.3 停止服务

```powershell
# 停止 cloudflared
Get-Process cloudflared -ErrorAction SilentlyContinue | Stop-Process -Force

# 停止 HTTP 服务器
Get-Process pwsh -ErrorAction SilentlyContinue | Where-Object { $_.Id -ne $PID } | Stop-Process -Force
```

### 8.4 如何安装 cloudflared（首次）

```powershell
winget install --id Cloudflare.cloudflared
```

安装后 `cloudflared.exe` 位于 `C:\Program Files (x86)\cloudflared\`。

---

## 9. 开发规范

### 9.1 技术栈约束
- **零依赖**：不引入任何框架或 npm 包
- **单文件架构**：所有 HTML/CSS/JS 在 `index.html` 内
- **LocalStorage 存储**：所有数据在客户端
- **Mobile First**：CSS 默认适配 320-480px，`max-width: 480px` 居中

### 9.2 代码风格
- CSS 使用 BEM 命名（如 `.todo-item__checkbox--done`）
- JS 使用事件委托（`data-action` 属性），避免重复绑定事件
- 所有日期计算使用本地时间（`YYYY-MM-DD` 格式），避免 UTC 歧义
- 页面切换通过 hash 路由 + CSS `display`/`transform` 切换

### 9.3 添加新功能时需注意
- 新增 DOM 元素使用 `data-action` + 事件委托模式
- 数据模型变更需考虑向后兼容（`Store.load()` 中的 `version` 字段可用于迁移）
- 计时器状态变更后需同步调用 `updateStats()` / `renderTodoList()` 刷新 UI
