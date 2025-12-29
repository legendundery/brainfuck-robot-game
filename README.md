**此项目是网协举办活动临时改造的项目（后端是临时写的），游戏最初参考[原项目](https://git.bitnp.net/perilousutopia/brainfuck-robot-game)**

# Brainfuck 机器人迷宫游戏

一个基于 Brainfuck 编程语言的网页游戏，玩家通过编写 Brainfuck 代码来控制机器人在 32x32 的迷宫中移动。

## 游戏特色

- 🧠 **Brainfuck 编程**：使用经典的 Brainfuck 语言控制机器人
- 🎮 **交互式界面**：实时显示内存状态、机器人位置和代码执行
- 🧩 **智能迷宫**：32x32 可扩展迷宫系统，支持自定义关卡
- ⚡ **多种执行模式**：正常执行、单步执行、暂停、快进
- 🎨 **美观界面**：现代化的 UI 设计，支持语法高亮

## 游戏规则

### 机器人控制指令

- **输出 1**：机器人左转
- **输出 2**：机器人前进
- **输出 3**：机器人右转

### 传感器输入

- **输入 0**：前方是普通路径
- **输入 1**：前方是墙壁
- **输入 2**：前方是终点

## 快速开始

1. 打开 `index.html` 文件在浏览器中运行游戏
2. 在左侧代码编辑器中编写 Brainfuck 代码
3. 点击"开始"按钮执行代码
4. 观察机器人如何根据你的代码在迷宫中移动

## 示例代码

### 简单前进

```brainfuck
// 初始化前进指令
++++++++++[>+>+++>+++++++>++++++++++<<<<-]>>>++.
>+.
.
```

### 使用传感器导航

```brainfuck
// 检测前方并前进
,          // 读取传感器输入
[          // 如果不是墙就前进
  >++<     // 准备前进指令
  .        // 执行前进
  ,        // 再次读取传感器
]
```

## 项目结构

```
brainfuck-robot-game/
├── index.html          # 主页面
├── css/
│   └── style.css       # 样式文件
├── js/
│   ├── main.js         # 主程序入口
│   ├── brainfuck.js    # Brainfuck解释器
│   ├── maze.js         # 迷宫引擎
│   ├── robot.js        # 机器人控制
│   └── ui.js           # 用户界面控制
└── maps/
    └── level1.json     # 关卡地图数据
```

## 功能模块

### Brainfuck 解释器 (`brainfuck.js`)

- 完整的 Brainfuck 指令集支持（><+-.,[]）
- 30000 字节内存管理
- 输入输出缓冲区
- 执行控制（开始、暂停、单步、停止）

### 迷宫引擎 (`maze.js`)

- 32x32 网格地图系统
- 随机迷宫生成算法
- 碰撞检测和路径验证
- 自定义地图加载支持

### 机器人控制 (`robot.js`)

- 机器人移动和转向逻辑
- 传感器输入处理
- 平滑动画效果
- 状态管理

### 用户界面 (`ui.js`)

- CodeMirror 代码编辑器集成
- 内存条可视化显示
- 控制按钮交互
- 实时状态更新

## 控制方式

### 按钮控制

- **开始**：重置并开始执行代码
- **暂停**：暂停代码执行
- **单步执行**：执行单个指令
- **快进**：加快执行速度
- **速度选择**：调整执行间隔时间

### 键盘快捷键

- **Ctrl+Enter**：开始/暂停
- **Ctrl+S**：单步执行
- **Ctrl+R**：重置游戏

## 扩展功能

### 自定义关卡

在 `maps/` 目录下创建 JSON 文件来定义自定义迷宫：

```json
{
  "level": 1,
  "name": "关卡名称",
  "grid": [
    [1, 1, 1, 1, 1],
    [1, 2, 0, 0, 1],
    [1, 0, 1, 0, 1],
    [1, 0, 0, 3, 1],
    [1, 1, 1, 1, 1]
  ],
  "startPos": { "x": 1, "y": 1 },
  "endPos": { "x": 3, "y": 3 }
}
```

### 网格编码

- `0`：路径
- `1`：墙壁
- `2`：起点
- `3`：终点

## 技术栈

- **前端**：HTML5, CSS3, JavaScript (ES6+)
- **代码编辑器**：CodeMirror
- **图形渲染**：Canvas 2D
- **架构**：模块化设计，事件驱动

## 分组与提交记录后端功能 (新增)

现在项目内置一个简单的 Node.js + SQLite 后端，用于：

- 管理参赛/学习分组 (创建、删除、重置)
- 记录每次代码运行结束（成功或失败）的提交信息
- 展示提交排行榜与统计数据

### 运行后端

1. 安装依赖：

```
npm install
```

2. 启动服务：

```
npm start
```

3. 开发模式（可选择不同端口/变量）：

```
PORT=3000 ADMIN_TOKEN=your_token npm run dev
```

服务器启动后访问：

- 游戏主页面：http://localhost:3000/index.html
- 管理后台：http://localhost:3000/admin
- 提交榜单：http://localhost:3000/scoreboard

### 环境变量

| 变量名      | 说明                         | 默认     |
| ----------- | ---------------------------- | -------- |
| PORT        | 服务监听端口                 | 3000     |
| ADMIN_TOKEN | 管理员令牌，用于保护管理接口 | admin123 |

### 数据存储方式

无需数据库；使用内存 + JSON 文件持久化方式。首次写入时会在 `data/` 目录生成 `data.json`：

```json
{
  "groups": [
    { "id": 1, "name": "示例组", "created_at": "2025-09-27T00:00:00.000Z" }
  ],
  "submissions": [
    {
      "id": 1,
      "group_id": 1,
      "code": "++++.",
      "code_length": 5,
      "success": 0,
      "steps": 0,
      "level": 0,
      "instruction_count": 12,
      "created_at": "2025-09-27T00:00:10.000Z"
    }
  ],
  "seq": { "group": 2, "submission": 2 }
}
```

特性与注意：

- 单进程安全；多进程/多实例会有覆盖风险。
- 每次创建分组/提交都会立即写回文件。
- 提交很多时文件会变大，可后期加归档/裁剪逻辑。
- 若需要更强并发/查询，再引入 SQLite 或其它数据库。

### 前端新增 UI

在 `index.html` 添加了“分组选择”下拉框。玩家必须选择分组，才会记录提交。执行完成（无论是否到达终点）都会自动上报。

### API 文档

Base URL: `http://localhost:PORT`

公共接口：

- `GET /api/groups` 列出所有分组
- `POST /api/submissions` 提交运行记录 `{ group_id, code, success, steps?, level?, instruction_count? }`
- `GET /api/submissions` 查询提交（支持 query: group_id, success=0|1, level, order=newest|oldest|shortest|longest, limit, offset）
- `GET /api/submissions/:id` 获取单条提交详情
- `GET /api/submissions/stats/summary` 汇总统计

管理接口（需 Header: `x-admin-token: ADMIN_TOKEN` 或 query `?admin_token=...`）：

- `POST /api/groups` `{ name }` 创建分组
- `DELETE /api/groups/:id` 删除分组
- `POST /api/groups/:id/reset` 清空该分组提交
- `POST /api/reset-all` 重置所有分组与提交

### 提交记录字段说明

| 字段              | 含义                                   |
| ----------------- | -------------------------------------- |
| code              | 本次执行的 Brainfuck 代码全文          |
| code_length       | 代码长度（字符数）                     |
| success           | 是否在执行结束时到达终点 (1/0)         |
| steps             | 预留：可扩展为动作步数（当前暂未收集） |
| level             | 关卡编号                               |
| instruction_count | 解释器实际执行/模拟到的指令数量        |

### 重置数据

```
node server.js --reset
```

会清空内存并重写一个新的 `data.json`。

### 部署建议

1. 服务器准备 Node.js 18+
2. 拉取代码并 `npm install`
3. 设置生产环境变量并使用进程守护：

```
PORT=8080 ADMIN_TOKEN=ProdSecret node server.js
```

或使用 pm2：

```
pm2 start server.js --name brainfuck-game --env production -- PORT=8080 ADMIN_TOKEN=ProdSecret
```

4. 结合 Nginx 反向代理并启用缓存（静态文件）。

示例 Nginx 片段：

```
location / {
  proxy_pass http://127.0.0.1:8080;
  proxy_set_header Host $host;
  proxy_set_header X-Real-IP $remote_addr;
}
```

### 安全与改进点

- 管理端简单基于固定 token，可升级为 JWT / Session。
- 目前未做代码长度限制，可在 `POST /api/submissions` 内加限制（如 >10KB 拒绝）。
- 如需统计执行时间，可在前端记录开始/结束时间并上报。
- 可添加去重（同组 + 相同代码 + 同结果）避免刷记录。
- 可设置文件大小阈值（例如 5MB）超出后只保留最近 N 条。

### 排行思路

当前 scoreboard 页面支持：按“最短成功代码”排序查看优化结果；可在后端增加 `best_submissions` 视图只保留每组最短成功一次。

示例 SQL（手动执行想法）：

```sql
SELECT group_id, MIN(code_length) AS best_len
FROM submissions WHERE success=1 GROUP BY group_id;
```

---

如需扩展更多统计（例如平均指令、失败率、最近活跃），可以新增 `/api/submissions/stats/extended` 端点。

## 浏览器兼容性

- Chrome 60+
- Firefox 55+
- Safari 12+
- Edge 79+

## 开发计划

- [ ] 更多预设关卡
- [ ] 代码保存和加载功能
- [ ] 成就系统
- [ ] 音效和音乐
- [ ] 移动端适配
- [ ] 多人对战模式

## 云服务器部署

### 方法一：自动部署脚本 (推荐)

1. **上传代码到服务器**

```bash
# 使用 git 克隆或 scp 上传代码
git clone https://github.com/your-username/brainfuck-robot-game.git
cd brainfuck-robot-game
```

2. **运行部署脚本**

```bash
chmod +x deploy.sh
./deploy.sh
```

3. **访问应用**

```
http://YOUR_SERVER_IP:3001
```

### 方法二：Docker 部署

1. **使用 Docker Compose (推荐)**

```bash
# 构建并启动
docker-compose up -d

# 查看日志
docker-compose logs -f

# 停止服务
docker-compose down
```

2. **单独使用 Docker**

```bash
# 构建镜像
docker build -t brainfuck-robot-game .

# 运行容器
docker run -d -p 3001:3001 \
  -v $(pwd)/data:/app/data \
  --name brainfuck-game \
  brainfuck-robot-game
```

### 方法三：PM2 手动部署

1. **安装依赖**

```bash
# 安装 Node.js 18+
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs

# 安装 PM2
sudo npm install -g pm2
```

2. **配置应用**

```bash
# 安装项目依赖
npm install

# 复制环境配置
cp .env.production .env

# 创建必要目录
mkdir -p logs data
```

3. **启动应用**

```bash
# 使用 PM2 启动
npm run pm2:start

# 保存 PM2 配置
pm2 save
pm2 startup
```

### 常用运维命令

```bash
# PM2 管理
npm run pm2:logs      # 查看日志
npm run pm2:restart   # 重启应用
npm run pm2:stop      # 停止应用
pm2 status            # 查看状态

# Docker 管理
docker-compose ps     # 查看容器状态
docker-compose logs   # 查看日志
docker-compose restart # 重启服务

# 系统监控
htop                  # 系统资源监控
netstat -tulpn | grep 3001  # 检查端口占用
```

### 生产环境配置

1. **环境变量设置** (`.env` 文件)

```env
NODE_ENV=production
PORT=3001
DISABLE_PERSIST=false
```

2. **防火墙配置**

```bash
sudo ufw allow 3001/tcp  # 开放应用端口
sudo ufw enable          # 启用防火墙
```

3. **域名配置** (可选)

- 配置 Nginx 反向代理
- 设置 SSL 证书
- 配置域名解析

### 故障排查

1. **检查服务状态**

```bash
pm2 status
curl -f http://localhost:3001/api/groups
```

2. **查看日志**

```bash
pm2 logs brainfuck-robot-game
tail -f logs/combined.log
```

3. **重启服务**

```bash
pm2 restart brainfuck-robot-game
# 或
sudo systemctl restart docker
```

## 开发环境

### 本地开发

```bash
npm install
npm run dev
```

### Live Server 配置

项目已包含 `.vscode/settings.json` 配置，支持：

- 忽略 JSON 文件变化（避免热重载导致页面刷新）
- 优化代码预览显示

## 贡献

欢迎提交 Issue 和 Pull Request 来改进这个项目！

## 许可证

MIT License

---

享受编程的乐趣！ 🚀

## 打包与上传到服务器

### 一键打包（npm script）

在项目根目录下运行：

```bash
npm run pack      # 打包全部源码（不含 node_modules、data、logs 等）
npm run pack:core # 只打包核心文件（最小体积）
```

打包后会生成 `brainfuck-robot-game.tar.gz` 文件。

### 使用 scp 上传到云服务器

```bash
# 上传整个打包包到服务器
scp brainfuck-robot-game.tar.gz username@your_server_ip:/home/username/

# 登录服务器后解压
ssh username@your_server_ip
cd /home/username
mkdir brainfuck-robot-game && tar xzvf brainfuck-robot-game.tar.gz -C brainfuck-robot-game
cd brainfuck-robot-game

# 然后按上文部署流程继续
```

- `username` 替换为你的服务器用户名
- `your_server_ip` 替换为你的服务器公网 IP
- 也可以用 `-P 端口号` 指定端口，如 `-P 2222`

如需只同步部分文件，也可用：

```bash
scp path/to/file username@your_server_ip:/home/username/brainfuck-robot-game/
```
