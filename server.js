// (移除先前添加的 /api/judge-multi：管理端已采用前端无界面评测，不再需要后端动态加载)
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
      featuredCodes: [],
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
    // 迁移：新增 featuredCodes
    if (!data.featuredCodes) {
      data.featuredCodes = [];
    }
    return data;
  } catch (e) {
    console.error("读取数据文件失败，使用空数据", e);
    return {
      groups: [],
      submissions: [],
      seq: { group: 1, submission: 1 },
      featuredCodes: [],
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

// 获取单个分组（包含 unlockedLevels）
app.get("/api/groups/:id", (req, res) => {
  const id = Number(req.params.id);
  const group = store.groups.find((g) => g.id === id);
  if (!group) return res.status(404).json({ error: "group not found" });
  res.json(group);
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
    featuredCodes: [],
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
      const MAX_LEVEL = 8; // 与前端 levels.js 的 levelnum 保持同步，如修改请同时调整
      if (nextLevel <= MAX_LEVEL && !group.unlockedLevels.includes(nextLevel)) {
        group.unlockedLevels.push(nextLevel);
        group.unlockedLevels.sort((a, b) => a - b);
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

// 按分组统计：通过题数 / 总提交数 / 通过率 / 最短成功代码长度 / 成功关卡集合
app.get("/api/submissions/stats/groups", (req, res) => {
  const stats = store.groups.map((g) => {
    const subs = store.submissions.filter((s) => s.group_id === g.id);
    const successSubs = subs.filter((s) => s.success === 1);
    const passLevels = [...new Set(successSubs.map((s) => s.level))];
    const shortestSuccess = successSubs
      .slice()
      .sort((a, b) => a.code_length - b.code_length)[0];
    return {
      group_id: g.id,
      group_name: g.name,
      total_submissions: subs.length,
      success_submissions: successSubs.length,
      pass_level_count: passLevels.length,
      pass_levels: passLevels.sort((a, b) => a - b),
      success_rate: subs.length
        ? Number(((successSubs.length / subs.length) * 100).toFixed(2))
        : 0,
      shortest_code_length: shortestSuccess
        ? shortestSuccess.code_length
        : null,
    };
  });
  res.json(stats);
});

// 返回已有提交里出现过的关卡列表（或全部已知关卡）
app.get("/api/submissions/levels", (req, res) => {
  const levels = [...new Set(store.submissions.map((s) => s.level))].sort(
    (a, b) => a - b
  );
  res.json(levels);
});

app.get("/api/submissions/:id", (req, res) => {
  const id = Number(req.params.id);
  const row = store.submissions.find((s) => s.id === id);
  if (!row) return res.status(404).json({ error: "Not found" });
  const group_name = (store.groups.find((g) => g.id === row.group_id) || {})
    .name;
  res.json({ ...row, group_name });
});

// 删除单条提交记录
app.delete("/api/submissions/:id", (req, res) => {
  const id = Number(req.params.id);
  const before = store.submissions.length;
  store.submissions = store.submissions.filter((s) => s.id !== id);
  if (store.submissions.length === before) {
    return res.status(404).json({ error: "Not found" });
  }
  persist();
  res.json({ deleted: 1 });
});

// 兼容某些限制 DELETE 的代理：POST /api/submissions/:id/delete
app.post("/api/submissions/:id/delete", (req, res) => {
  const id = Number(req.params.id);
  const before = store.submissions.length;
  store.submissions = store.submissions.filter((s) => s.id !== id);
  if (store.submissions.length === before) {
    return res.status(404).json({ error: "Not found" });
  }
  persist();
  res.json({ deleted: 1, via: "post" });
});

// -------- Featured Codes (优秀代码榜) API --------
// 数据结构: { id, author, code, code_length, levels_passed: [number], show_code:boolean, instruction_counts: { [level]: number }, created_at }

function validateFeaturedPayload(body, partial = false) {
  const err = (msg) => ({ ok: false, msg });
  if (!partial) {
    if (!body.author || typeof body.author !== "string")
      return err("author required");
    if (typeof body.code !== "string") return err("code required");
    if (!Array.isArray(body.levels_passed))
      return err("levels_passed must be array");
  }
  if (body.levels_passed && !Array.isArray(body.levels_passed))
    return err("levels_passed must be array");
  if (
    body.levels_passed &&
    body.levels_passed.some((l) => typeof l !== "number")
  )
    return err("levels_passed items must be number");
  if (body.instruction_counts && typeof body.instruction_counts !== "object")
    return err("instruction_counts must be object");
  return { ok: true };
}

let featuredSeq = 1; // 独立自增（不放进 seq 以免影响旧数据结构）
if (store.featuredCodes && store.featuredCodes.length) {
  featuredSeq = Math.max(...store.featuredCodes.map((f) => f.id)) + 1;
}

// GET 列表 & 排序
app.get("/api/featured-codes", (req, res) => {
  const { sort = "levels", order = "desc" } = req.query; // sort: levels|length|instr
  let list = store.featuredCodes.slice();
  switch (sort) {
    case "length":
      list.sort((a, b) => a.code_length - b.code_length);
      break;
    case "instr":
      // 以总指令数求和排序
      list.sort((a, b) => sumInstr(a) - sumInstr(b));
      break;
    case "levels":
    default:
      // 先按通过关卡数降序，若相同按代码长度升序
      list.sort((a, b) => {
        const diff = b.levels_passed.length - a.levels_passed.length;
        if (diff !== 0) return diff;
        return a.code_length - b.code_length;
      });
  }
  if (order === "asc") {
    if (sort === "levels") {
      // levels 升序：通过数升序，同通过数时代码长度仍升序
      list.sort((a, b) => {
        const diff = a.levels_passed.length - b.levels_passed.length;
        if (diff !== 0) return diff;
        return a.code_length - b.code_length;
      });
    } else {
      list.reverse();
    }
  }
  res.json(list);
});

// GET 单条
app.get("/api/featured-codes/:id", (req, res) => {
  const id = Number(req.params.id);
  const item = store.featuredCodes.find((f) => f.id === id);
  if (!item) return res.status(404).json({ error: "Not found" });
  res.json(item);
});

function sumInstr(item) {
  if (!item.instruction_counts) return 0;
  return Object.values(item.instruction_counts).reduce(
    (s, v) => s + (Number(v) || 0),
    0
  );
}

// POST 新增
app.post("/api/featured-codes", (req, res) => {
  const v = validateFeaturedPayload(req.body);
  if (!v.ok) return res.status(400).json({ error: v.msg });
  const {
    author,
    code,
    levels_passed,
    show_code = true,
    instruction_counts = {},
  } = req.body;
  const item = {
    id: featuredSeq++,
    author: author.trim(),
    code,
    code_length: code.length,
    levels_passed: [...new Set(levels_passed)].sort((a, b) => a - b),
    show_code: !!show_code,
    instruction_counts,
    created_at: new Date().toISOString(),
  };
  store.featuredCodes.push(item);
  persist();
  res.json(item);
});

// PUT 更新
app.put("/api/featured-codes/:id", (req, res) => {
  const id = Number(req.params.id);
  const item = store.featuredCodes.find((f) => f.id === id);
  if (!item) return res.status(404).json({ error: "Not found" });
  const v = validateFeaturedPayload(req.body, true);
  if (!v.ok) return res.status(400).json({ error: v.msg });
  const { author, code, levels_passed, show_code, instruction_counts } =
    req.body;
  if (author !== undefined) item.author = String(author);
  if (code !== undefined) {
    item.code = String(code);
    item.code_length = item.code.length;
  }
  if (levels_passed !== undefined) {
    item.levels_passed = [...new Set(levels_passed)].sort((a, b) => a - b);
  }
  if (show_code !== undefined) item.show_code = !!show_code;
  if (instruction_counts !== undefined)
    item.instruction_counts = instruction_counts || {};
  persist();
  res.json(item);
});

// DELETE 单条
app.delete("/api/featured-codes/:id", (req, res) => {
  const id = Number(req.params.id);
  const before = store.featuredCodes.length;
  store.featuredCodes = store.featuredCodes.filter((f) => f.id !== id);
  if (store.featuredCodes.length === before)
    return res.status(404).json({ error: "Not found" });
  persist();
  res.json({ deleted: 1 });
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
