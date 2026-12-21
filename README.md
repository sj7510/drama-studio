# 短剧工坊 (DramaStudio)

AI 短剧工作计划管理工具——给 AI 短剧制作团队用的本地进度工作台。Windows 桌面端，**本地离线运行**，SQLite 存储，不联网。

## 功能

- 📋 **项目管理**：剧名、状态（筹备中 / 制作中 / 已暂停 / 已完成）、起止日期、协作成员
- 🎬 **剧集进度**：5 种状态（画布 / 生成 / 编辑 / 修订 / 完成）、单集负责人、按状态筛选
- 🔢 **批量操作**：追剧集数（上限 500）、批量分配负责人
- ✅ **整剧工作**：剧本、提示词、素材、交付四项整体进度
- 📊 **综合进度**：集完成度 80% + 整剧工作 20%，实时计算
- 👥 **成员管理**：成员关联项目 / 剧集统计、级联删除
- 🗑️ **回收站**：软删除项目，一键恢复或彻底删除
- 💾 **数据备份**：内置 SQLite 快照备份，一键导出

## 技术栈

| 层 | 技术 |
|---|---|
| 桌面壳 | Electron ^45（内置 Node 24） |
| 构建 | electron-vite 6 + Vite 7 |
| 渲染层 | Vue 3.5 + TypeScript + vue-router 4 |
| 数据库 | `node:sqlite`（Electron 内置，同步 API） |
| 打包 | electron-builder 26（NSIS 安装包） |
| 测试 | Vitest + 真实 SQLite 集成测试 |

**无运行时依赖**。

## 目录结构

```
src/
├─ main/          # Electron 主进程
│  ├─ db/         # SQLite 连接 / 迁移 / 数据访问层
│  ├─ services/   # 业务服务（项目 / 成员 / 备份）
│  ├─ ipc/        # IPC 通道注册
│  └─ util/
├─ preload/       # contextBridge 安全桥接
├─ shared/        # 主进程 + 渲染进程共享类型与领域规则
└─ renderer/      # Vue 3 渲染进程（views / components / composables）
tests/            # Vitest 单测（含真实 SQLite 集成测试）
electron-builder.yml
```

## 开发

```bash
# 安装依赖
npm install

# 开发（热更新）
npm run dev

# 类型检查
npm run typecheck

# 运行测试（19 条）
npm test

# 构建 out/
npm run build
```

**注意**：`node:sqlite` 是 Electron 45 内置模块，不需要额外编译。如果 `npm install` 的 postinstall 失败（better-sqlite3 已移除，是残留），跳过即可。

### 国内网络镜像

```powershell
$env:ELECTRON_MIRROR="https://npmmirror.com/mirrors/electron/"
$env:ELECTRON_BUILDER_BINARIES_MIRROR="https://npmmirror.com/mirrors/electron-builder-binaries/"
```

## 打包安装包

```bash
# NSIS 安装包（输出到 release/）
npm run build:win
```

生成 `release/DramaStudio-{version}-setup.exe`（~116 MB），支持自定义安装目录，创建桌面 / 开始菜单快捷方式。

## 数据备份与迁移

### 数据在哪里？

所有数据存储在 Windows 用户目录下的 SQLite 文件：

```
%APPDATA%\DramaStudio\data.db
```

- Windows 会把 `%APPDATA%` 解析为 `C:\Users\<用户名>\AppData\Roaming`
- 目录名固定为 `DramaStudio`（英文），避免中文路径编码问题
- 首次启动自动创建；卸载软件**不会删除数据**

### 方式一：软件内置备份（推荐）

1. 打开软件
2. 点击右上角或系统菜单里的 **备份数据** 按钮
3. 选择保存位置，默认文件名 `短剧工坊-备份-YYYY-MM-DD.db`
4. 这是一个完整的 SQLite 数据库快照，包含项目、剧集、成员全部数据

**恢复步骤**（换机器或重装后）：

1. 关闭短剧工坊
2. 把备份的 `.db` 文件重命名为 `data.db`
3. 复制到 `%APPDATA%\DramaStudio\`，覆盖现有文件
4. 重新打开软件即可

### 方式二：手动复制文件

**备份**：关闭软件 → 直接复制 `%APPDATA%\DramaStudio\data.db` 到任意位置

**恢复**：关闭软件 → 把备份文件复制回 `%APPDATA%\DramaStudio\data.db`

> ⚠️ 恢复前务必关闭软件，否则可能因 SQLite 文件锁导致数据损坏。建议先删空目录里的旧文件再复制。

### 迁移到另一台电脑

1. 旧电脑：关闭软件，复制 `%APPDATA%\DramaStudio\data.db`
2. 新电脑：安装短剧工坊 → 打开一次（会自动创建数据目录）→ 关闭软件
3. 新电脑：把旧的 `data.db` 覆盖到 `%APPDATA%\DramaStudio\`
4. 重新打开软件，所有数据就在了

### 自动备份（计划中）

v0.2 预计支持启动时自动按周保留最近 5 份快照，路径可配置。

## 数据模型（5 张表）

```sql
members       id, name, role, color
projects      id, name, status, start_date, planned_end_date, actual_end_date, deleted(0/1)
project_members (project_id, member_id)   -- 多对多
episodes      id, project_id, episode_no, status, owner_id
project_tasks id, project_id, task_key(script/prompt/asset/delivery), status(todo/doing/done)
settings      key, value                  -- 窗口尺寸等
```

外键级联：删除成员 → 剧集负责人自动清空；删除项目 → 剧集和整剧工作自动删除。

## 进度公式（唯一入口）

在 `src/shared/domain.ts` 里定义：

```
集完成度       = 仅 status='done' 的集数 / 总集数 × 100
整剧工作进度   = done 项数 / 4 × 100
综合进度       = Math.round(集完成度 × 0.8 + 整剧工作 × 0.2)
```

修改规则时改这一处即可，主进程和渲染进程都引用。

## 安全设计

- `contextIsolation: true` / `nodeIntegration: false` / `sandbox: true`
- 单实例锁，防止多开
- IPC 统一包装为 `{ ok, data | message }`，主进程侧枚举值校验不信任前端
- 数据库 `PRAGMA foreign_keys=ON`，外键约束保证数据一致性
- `VACUUM INTO` 备份比直接复制更安全（WAL 模式下避免丢最近提交）

## 开发约定

### node:sqlite 注意事项

1. **结果行是 null 原型对象**：IPC 结构化克隆会失败，`db/index.ts` 里统一 `{ ...row }` 转普通对象
2. **事务嵌套**：SQLite 不支持嵌套 BEGIN，`transaction()` 内部用计数器，内层复用外层事务
3. **PREPARED 语句参数**：始终显式传 `null`，不要依赖 `undefined`
4. **必须的 PRAGMA**：每次连接后设置 `journal_mode=WAL / synchronous=NORMAL / busy_timeout=5000 / foreign_keys=ON`

### 新增功能步骤

1. `src/shared/types.ts` 加类型（如需）
2. `src/shared/ipc-contract.ts` 加 IPC 常量 + `DramaApi` 签名
3. `src/main/db/repo/` 加数据访问方法
4. `src/main/services/` 加业务逻辑
5. `src/main/ipc/index.ts` 注册 handler
6. `src/preload/index.ts` 暴露到 `window.api`
7. 渲染进程直接调用 `await call(window.api.xxx(...))`

## License

MIT
