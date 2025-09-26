import express from "express";
import cors from "cors";
import morgan from "morgan";
import fs from "fs";
import path from "path";
import dotenv from "dotenv";
import { fileURLToPath } from "url";

// 计算当前文件所在目录，避免从父目录启动导致静态路径错位
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json({ limit: "200kb" }));
app.use(morgan("dev"));

// 简单 JSON 文件持久化（在data目录下，已配置Live Server忽略）
const dataDir = path.join(__dirname, "data");
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir);
const dataFile = path.join(dataDir, "data.json");

function loadData() {
  if (!fs.existsSync(dataFile)) {
    return {
      groups: [],
      submissions: [],
      seq: { group: 1, submission: 1 },
      globalSettings: { speed: 500, fastForwardEnabled: false },
    };
  }
  try {
    const raw = fs.readFileSync(dataFile, "utf-8");
    const data = JSON.parse(raw);
    // 确保全局设置存在
    if (!data.globalSettings) {
      data.globalSettings = { speed: 500, fastForwardEnabled: false };
    }
    // 确保现有分组有解锁状态
    data.groups.forEach((group) => {
      if (!group.unlockedLevels) {
        group.unlockedLevels = [0]; // 默认解锁关卡0
      }
    });
    return data;
  } catch (e) {
    console.error("读取数据文件失败，使用空数据", e);
    return {
      groups: [],
      submissions: [],
      seq: { group: 1, submission: 1 },
      globalSettings: { speed: 500, fastForwardEnabled: false },
    };
  }
}

let store = loadData();
function persist() {
  // 可以通过环境变量禁用持久化来测试
  if (process.env.DISABLE_PERSIST === "true") {
    console.log("数据持久化已禁用");
    return;
  }

  try {
    fs.writeFileSync(dataFile, JSON.stringify(store, null, 2));
    console.log("数据已持久化到:", dataFile);
  } catch (e) {
    console.error("写入数据文件失败", e);
  }
}

// 重置命令
if (process.argv.includes("--reset")) {
  store = { groups: [], submissions: [], seq: { group: 1, submission: 1 } };
  persist();
  console.log("Data reset.");
}

// 静态资源根目录 = 当前 server.js 所在目录
app.use(express.static(__dirname));
console.log("[STATIC] root =", __dirname);

// 健康检查
app.get("/api/ping", (req, res) => res.json({ ok: true, time: Date.now() }));

// -------- Groups API --------
app.get("/api/groups", (req, res) => {
  res.json(store.groups);
});

app.post("/api/groups", (req, res) => {
  const { name } = req.body;
  if (!name) return res.status(400).json({ error: "name required" });
  if (store.groups.some((g) => g.name === name)) {
    return res.status(400).json({ error: "group exists" });
  }
  const group = {
    id: store.seq.group++,
    name,
    created_at: new Date().toISOString(),
    unlockedLevels: [0, 1], // 临时修改：默认解锁关卡0和1，便于测试
  };
  store.groups.push(group);
  persist();
  res.json(group);
});

app.delete("/api/groups/:id", (req, res) => {
  const id = Number(req.params.id);
  const before = store.groups.length;
  store.groups = store.groups.filter((g) => g.id !== id);
  store.submissions = store.submissions.filter((s) => s.group_id !== id);
  persist();
  res.json({ deleted: before - store.groups.length });
});

app.post("/api/groups/:id/reset", (req, res) => {
  const id = Number(req.params.id);
  const before = store.submissions.length;
  store.submissions = store.submissions.filter((s) => s.group_id !== id);
  persist();
  res.json({ reset: true, removed: before - store.submissions.length });
});

// -------- Level Unlock API --------

// -------- Global Settings API --------
app.get("/api/global-settings", (req, res) => {
  res.json(store.globalSettings);
});

app.post("/api/global-settings", (req, res) => {
  const { speed, fastForwardEnabled } = req.body;
  if (speed !== undefined) {
    store.globalSettings.speed = Number(speed);
  }
  if (fastForwardEnabled !== undefined) {
    store.globalSettings.fastForwardEnabled = Boolean(fastForwardEnabled);
  }
  persist();
  res.json(store.globalSettings);
});

app.post("/api/reset-all", (req, res) => {
  store = {
    groups: [],
    submissions: [],
    seq: { group: 1, submission: 1 },
    globalSettings: { speed: 500, fastForwardEnabled: false },
  };
  persist();
  res.json({ reset: true });
});

// -------- Submissions API --------
app.post("/api/submissions", (req, res) => {
  const { group_id, code, success, steps, level, instruction_count } = req.body;
  if (!group_id || typeof code !== "string")
    return res.status(400).json({ error: "group_id and code required" });
  if (!store.groups.some((g) => g.id === Number(group_id)))
    return res.status(400).json({ error: "group not found" });
  const submission = {
    id: store.seq.submission++,
    group_id: Number(group_id),
    code,
    code_length: code.length,
    success: success ? 1 : 0,
    steps: steps || 0,
    level: level || 0,
    instruction_count: instruction_count || 0,
    created_at: new Date().toISOString(),
  };
  store.submissions.push(submission);

  // 如果提交成功，检查是否需要解锁下一关
  if (submission.success === 1) {
    const group = store.groups.find((g) => g.id === submission.group_id);
    if (group && group.unlockedLevels) {
      const nextLevel = submission.level + 1;
      // 如果下一关存在且尚未解锁，则解锁它
      if (nextLevel <= 3 && !group.unlockedLevels.includes(nextLevel)) {
        group.unlockedLevels.push(nextLevel);
        group.unlockedLevels.sort((a, b) => a - b); // 确保排序
      }
    }
  }

  persist();
  res.json({ id: submission.id });
});

app.get("/api/submissions", (req, res) => {
  const {
    group_id,
    success,
    limit = 100,
    offset = 0,
    level,
    order = "newest",
  } = req.query;
  let list = [...store.submissions];
  if (group_id) list = list.filter((s) => s.group_id === Number(group_id));
  if (success === "0" || success === "1")
    list = list.filter((s) => s.success === Number(success));
  if (level) list = list.filter((s) => s.level === Number(level));
  // 关联组名
  list = list.map((s) => ({
    ...s,
    group_name: (store.groups.find((g) => g.id === s.group_id) || {}).name,
  }));
  switch (order) {
    case "shortest":
      list.sort((a, b) => a.code_length - b.code_length);
      break;
    case "longest":
      list.sort((a, b) => b.code_length - a.code_length);
      break;
    case "oldest":
      list.sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
      break;
    default:
      list.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  }
  const lim = Math.min(Number(limit), 500);
  const off = Number(offset);
  res.json(list.slice(off, off + lim));
});

app.get("/api/submissions/stats/summary", (req, res) => {
  const totalGroups = store.groups.length;
  const totalSubmissions = store.submissions.length;
  const successCount = store.submissions.filter((s) => s.success === 1).length;
  const successSorted = store.submissions
    .filter((s) => s.success === 1)
    .sort((a, b) => a.code_length - b.code_length);
  const shortest = successSorted[0] || null;
  res.json({
    totalGroups,
    totalSubmissions,
    successCount,
    shortest: shortest && {
      code_length: shortest.code_length,
      group_id: shortest.group_id,
      id: shortest.id,
    },
  });
});

app.get("/api/submissions/:id", (req, res) => {
  const id = Number(req.params.id);
  const row = store.submissions.find((s) => s.id === id);
  if (!row) return res.status(404).json({ error: "Not found" });
  const group_name = (store.groups.find((g) => g.id === row.group_id) || {})
    .name;
  res.json({ ...row, group_name });
});

// 前端页面快捷路由
app.get("/admin", (req, res) =>
  res.sendFile(path.join(__dirname, "admin.html"))
);
app.get("/scoreboard", (req, res) =>
  res.sendFile(path.join(__dirname, "scoreboard.html"))
);

app.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
});
