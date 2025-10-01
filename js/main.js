// 主程序类 - 整合所有模块
class BrainfuckRobotGame {
  constructor() {
    // 初始化各个模块
    this.maze = new MazeEngine("mazeCanvas");
    this.robot = new RobotController(this.maze);
    this.brainfuck = new BrainfuckInterpreter();
    this.ui = new UIController();

    // 游戏状态
    this.isGameRunning = false;
    this.currentLevel = 0; // 从关卡0开始
    this.globalSettings = { speed: 500, fastForwardEnabled: false }; // 默认全局设置

    // 初始化游戏
    this.initializeGame();
  }

  // 初始化游戏
  initializeGame() {
    // 设置Brainfuck解释器回调
    this.brainfuck.setCallbacks({
      onMemoryUpdate: (memory, pointer) => {
        this.ui.updateMemoryDisplay(memory, pointer);
        this.updateUIStatus(); // 添加UI状态更新，确保高亮更新
      },
      onOutput: (output) => {
        this.handleBrainfuckOutput(output);
      },
      onStatusChange: (status, message) => {
        this.handleBrainfuckStatusChange(status, message);
      },
    });

    // 设置机器人回调
    this.robot.setCallbacks({
      onPositionChange: (position) => {
        this.ui.updateRobotPosition(position.x, position.y);
      },
      onDirectionChange: (direction) => {
        this.ui.updateRobotDirection(direction);
      },
      onAction: (action) => {
        this.handleRobotAction(action);
      },
    });

    // 设置UI回调
    this.ui.setCallbacks({
      onStart: () => {
        this.startGame();
      },
      onContinue: () => {
        this.continueGame();
      },
      onPause: () => {
        this.pauseGame();
      },
      onStep: () => {
        this.stepGame();
      },
      onFastForward: () => {
        this.fastForwardGame();
      },
      onSpeedChange: (speed) => {
        this.changeExecutionSpeed(speed);
      },
      onReset: () => {
        this.resetGame();
      },
      onCodeChange: () => {
        this.handleCodeChange();
      },
    });

    // 加载默认关卡
    this.loadDefaultLevel();

    // 初始渲染
    this.maze.render();
    this.updateUIStatus();

    // 确保初始状态正确
    this.isGameRunning = false;
    this.ui.setStoppedState();

    // 延迟确保状态设置生效
    setTimeout(() => {
      this.ui.setStoppedState();
      console.log("游戏初始化完成，开始按钮应该可用");
    }, 100);

    // 加载全局设置
    this.loadGlobalSettings();
  }

  // 加载全局设置
  async loadGlobalSettings() {
    try {
      const API_BASE = window.detectApiBase ? window.detectApiBase() : "";
      const response = await fetch(API_BASE + "/api/global-settings");
      if (response.ok) {
        this.globalSettings = await response.json();
        this.updateUIBasedOnGlobalSettings();
      }
    } catch (e) {
      console.warn("无法加载全局设置，使用默认值", e);
    }
  }

  // 根据全局设置更新UI
  updateUIBasedOnGlobalSettings() {
    // 更新快进按钮显示状态
    const fastForwardBtn = document.getElementById("fastForwardBtn");
    if (fastForwardBtn) {
      fastForwardBtn.style.display = this.globalSettings.fastForwardEnabled
        ? "inline-block"
        : "none";
    }
  }

  // 加载默认关卡
  loadDefaultLevel() {
    // 优先使用嵌入的关卡数据，避免CORS问题
    if (window.LevelData && window.LevelData.level0) {
      console.log("使用嵌入的level0关卡数据");
      this.loadLevel(window.LevelData.level0);
    } else {
      // 备用方案：尝试从文件加载
      this.loadLevelFromFile();
    }
  }

  // 从文件加载关卡（备用方案）
  loadLevelFromFile() {
    fetch("maps/level1.json")
      .then((response) => {
        if (!response.ok) {
          throw new Error("无法加载level1.json");
        }
        return response.json();
      })
      .then((levelData) => {
        console.log("成功从文件加载level1.json关卡");
        this.loadLevel(levelData);
      })
      .catch((error) => {
        console.warn("无法从文件加载level1.json:", error);
        // 使用默认关卡
        this.useDefaultLevel();
      });
  }

  // 使用默认关卡
  useDefaultLevel() {
    if (window.LevelData && window.LevelData.defaultLevel) {
      console.log("使用默认关卡数据");
      this.loadLevel(window.LevelData.defaultLevel);
    } else {
      // 最后的备用方案
      this.createDefaultMaze();
    }
  }

  // 创建默认迷宫（最后的备用方案）
  createDefaultMaze() {
    const defaultMazeData = {
      level: 0,
      grid: [
        [1, 1, 1, 1, 1],
        [1, 2, 0, 0, 1],
        [1, 0, 1, 0, 1],
        [1, 0, 0, 3, 1],
        [1, 1, 1, 1, 1],
      ],
      startPos: { x: 1, y: 1 },
      endPos: { x: 3, y: 3 },
    };
    this.loadLevel(defaultMazeData);
  }

  // 开始游戏
  startGame() {
    if (this.isGameRunning) return;

    // 重置所有状态
    this.robot.reset();
    this.brainfuck.initialize(this.ui.getCode());

    // 设置执行速度（从全局设置获取）
    const speed = this.globalSettings.speed;
    this.brainfuck.setSpeed(speed);
    this.robot.setExecutionSpeed(speed); // 同时设置机器人执行速度

    // 更新UI状态
    this.ui.setRunningState();
    this.ui.updateStatus("执行中...", "running");

    this.isGameRunning = true;

    // 开始执行Brainfuck代码
    this.brainfuck.startExecution();
  }

  // 暂停游戏
  pauseGame() {
    if (!this.isGameRunning) return;

    this.brainfuck.pauseExecution();
    this.ui.setPausedState();
    this.ui.updateStatus("已暂停", "paused");

    this.isGameRunning = false;
  }

  // 继续游戏
  continueGame() {
    if (this.isGameRunning) return;

    // 设置执行速度（从全局设置获取）
    const speed = this.globalSettings.speed;
    this.brainfuck.setSpeed(speed);
    this.robot.setExecutionSpeed(speed);

    // 更新UI状态
    this.ui.setRunningState();
    this.ui.updateStatus("执行中...", "running");

    this.isGameRunning = true;

    // 继续执行Brainfuck代码
    this.brainfuck.continueExecution();
  }

  // 单步执行
  stepGame() {
    if (this.isGameRunning) return;

    // 如果游戏未开始，先初始化
    if (this.brainfuck.instructionPointer === 0) {
      this.robot.reset();
      this.brainfuck.initialize(this.ui.getCode());
    }

    // 单步模式：如果下一条指令是',' 且当前没有输入，提前注入一次传感器（前方格子类型）
    if (
      this.brainfuck.instructionPointer < this.brainfuck.code.length &&
      this.brainfuck.code[this.brainfuck.instructionPointer] === "," &&
      this.brainfuck.inputBuffer.length === 0
    ) {
      const frontCell = this.robot.getFrontCellType();
      this.brainfuck.addInput(frontCell);
    }

    this.brainfuck.stepExecution();
    this.updateUIStatus();
  }

  // 快进游戏 - 立即计算执行结果
  fastForwardGame() {
    // 检查快进是否被启用
    if (!this.globalSettings.fastForwardEnabled) {
      this.ui.showMessage("快进功能已被管理员禁用", "error");
      return;
    }

    if (this.isGameRunning) {
      this.pauseGame(); // 如果正在运行，先暂停
    }

    // 重置所有状态
    this.robot.reset();
    const code = this.ui.getCode();
    this.brainfuck.initialize(code);

    // 模拟执行所有代码
    const result = this.simulateExecution(code);

    if (result.success) {
      // 立即移动到最终位置和朝向
      this.robot.position = {
        x: result.finalPosition.x,
        y: result.finalPosition.y,
      };
      this.robot.direction = result.finalDirection;
      this.robot.stopAnimations(); // 停止任何动画

      // 更新迷宫显示
      this.maze.setRobotPosition(
        result.finalPosition.x,
        result.finalPosition.y,
        result.finalDirection
      );

      // 同步更新Brainfuck状态到最终状态
      if (result.finalBFState) {
        this.brainfuck.memory = [...result.finalBFState.memory];
        this.brainfuck.pointer = result.finalBFState.pointer;
        this.brainfuck.instructionPointer =
          result.finalBFState.instructionPointer;
        this.brainfuck.outputBuffer = [...result.finalBFState.outputBuffer];
      }

      // 停止游戏
      this.brainfuck.stopExecution();
      this.isGameRunning = false;

      // 更新内存条显示
      if (this.brainfuck.onMemoryUpdate) {
        this.brainfuck.onMemoryUpdate(
          this.brainfuck.memory,
          this.brainfuck.pointer
        );
      }

      // 同步更新机器人位置和方向显示
      this.ui.updateRobotPosition(
        result.finalPosition.x,
        result.finalPosition.y
      );
      this.ui.updateRobotDirection(result.finalDirection);

      this.ui.updateStatus("快速计算完成", "completed");
      this.ui.setButtonState("start", true);
      this.ui.setButtonState("pause", false);
      this.ui.setButtonState("step", false);

      // 更新指令指针显示
      this.ui.updateInstructionPointer(
        this.brainfuck.instructionPointer,
        this.brainfuck.code.length
      );
      this.ui.highlightInstruction(this.brainfuck.instructionPointer);

      // 检查是否到达终点（只有在停机时在终点才判定获胜）
      if (this.maze.isAtEnd()) {
        // 触发关卡完成处理，和正常通关一样待遇
        this.handleLevelCompletion();
        if (window.__reportSubmission) {
          window.__reportSubmission({
            success: true,
            level: this.currentLevel,
            instruction_count: result.instructionCount,
          });
        }
      } else {
        // 快速执行完成但未成功，重置游戏状态
        this.isGameRunning = false;
        this.ui.setStoppedState();
        this.ui.showMessage(
          `快速计算完成。最终位置: (${result.finalPosition.x}, ${
            result.finalPosition.y
          }), 朝向: ${this.robot.getDirectionName()}`,
          "info"
        );
        if (window.__reportSubmission) {
          window.__reportSubmission({
            success: false,
            level: this.currentLevel,
            instruction_count: result.instructionCount,
          });
        }
      }
    } else {
      // 执行失败，重置机器人和游戏状态
      this.robot.reset();
      this.isGameRunning = false;
      this.ui.setStoppedState();

      // 同步更新重置后的机器人位置和方向显示
      this.ui.updateRobotPosition(this.robot.position.x, this.robot.position.y);
      this.ui.updateRobotDirection(this.robot.direction);

      // 如果是超过指令次数限制，显示弹出窗口提示
      if (result.message && result.message.includes("超过100000次")) {
        console.warn(result.message); // 弹出窗口提示
      }

      this.ui.showMessage(result.message, "error");
    }

    this.updateUIStatus();
  }

  // 改变执行速度
  changeExecutionSpeed(speed) {
    // 如果游戏正在运行，先停止游戏
    if (this.isGameRunning) {
      this.pauseGame();
      this.ui.showMessage(`执行速度已更改为: ${speed}ms，游戏已暂停`, "info");
    } else {
      this.ui.showMessage(`执行速度设置为: ${speed}ms`, "info");
    }

    // 设置新的执行速度
    this.brainfuck.setSpeed(speed);
    this.robot.setExecutionSpeed(speed); // 同时设置机器人执行速度
  }

  // 处理Brainfuck输出
  handleBrainfuckOutput(output) {
    // 将输出传递给机器人处理
    this.robot.processOutput(output);

    // 更新UI状态
    this.updateUIStatus();
  }

  // 处理Brainfuck状态变化
  handleBrainfuckStatusChange(status, message) {
    switch (status) {
      case "running":
        this.ui.updateStatus("执行中...", "running");
        break;
      case "paused":
        this.ui.updateStatus("已暂停", "paused");
        this.ui.setPausedState();
        this.isGameRunning = false;
        break;
      case "stopped":
        this.ui.updateStatus("已停止", "info");
        this.ui.setStoppedState();
        this.isGameRunning = false;
        break;
      case "completed":
        this.ui.updateStatus("执行完成", "completed");
        this.ui.setStoppedState();
        this.isGameRunning = false;

        // 等待最后一个动画完成后再判断是否获胜
        this.waitForAnimationCompletion().then(() => {
          // 检查是否到达终点（只有在停机时在终点才判定获胜）
          if (this.maze.isAtEnd()) {
            this.handleLevelCompletion(); // 处理关卡完成
            // 上报成功提交
            if (window.__reportSubmission) {
              window.__reportSubmission({
                success: true,
                level: this.currentLevel,
                instruction_count: this.brainfuck.instructionPointer,
              });
            }
          } else {
            this.ui.showMessage("执行完成，但未到达终点", "info");
            if (window.__reportSubmission) {
              window.__reportSubmission({
                success: false,
                level: this.currentLevel,
                instruction_count: this.brainfuck.instructionPointer,
              });
            }
          }
        });
        break;
      case "error":
        this.ui.updateStatus(`错误: ${message}`, "error");
        this.ui.setStoppedState();
        this.isGameRunning = false;
        this.ui.showMessage(`执行错误: ${message}`, "error");
        break;
    }

    this.updateUIStatus();
  }

  // 处理机器人动作
  handleRobotAction(action) {
    switch (action) {
      case "reachedEnd":
        // 不再在这里判定获胜，只在程序完成时判定
        break;
      case "blocked":
        // 机器人被墙阻挡，可以添加音效或视觉反馈
        break;
    }
  }

  // 处理关卡完成
  handleLevelCompletion() {
    // 停止游戏运行状态
    this.isGameRunning = false;
    this.ui.setStoppedState();

    // 如果完成了所有关卡，显示胜利页面
    if (this.currentLevel >= window.LevelData.levelnum) {
      this.ui.showMessage(`恭喜！完成了所有关卡！`, "success", 5000);
      setTimeout(() => {
        this.showVictoryPage();
      }, 3000);
    } else {
      // 显示完成当前关卡的消息
      this.ui.showMessage(
        `恭喜！成功通关关卡${this.currentLevel}！3秒后自动进入下一关...`,
        "success",
        3000
      );

      // 3秒后自动进入下一关
      setTimeout(() => {
        console.log("准备加载下一关...", this.currentLevel + 1);
        this.loadNextLevel();
        console.log("下一关加载完成");
        // 自动跳关后同步下拉选择
        this.syncLevelSelect();
        // 刷新解锁状态（成功提交已在后端写入 unlockedLevels，这里立即反映）
        if (this.refreshUnlockedLevels) {
          this.refreshUnlockedLevels();
        }
      }, 3000);
    }
  }

  // 加载下一关
  loadNextLevel() {
    const nextLevel = this.currentLevel + 1;
    const levelKey = `level${nextLevel}`;

    if (window.LevelData && window.LevelData[levelKey]) {
      this.loadLevelWithReset(window.LevelData[levelKey]);
      this.ui.showMessage(
        `已切换到关卡${nextLevel}: ${window.LevelData[levelKey].name}`,
        "info"
      );
    } else {
      this.ui.showMessage("没有找到下一关数据", "error");
    }
  }

  // 带重置的关卡加载（保留代码）
  loadLevelWithReset(levelData) {
    // 保存当前代码
    const currentCode = this.ui.getCode();

    // 停止游戏执行
    this.brainfuck.stopExecution();
    this.robot.stopAnimations();

    // 加载新关卡
    this.maze.loadCustomMap(levelData);
    this.robot.reset();
    this.currentLevel = levelData.level;

    // 重置Brainfuck状态（保留代码）
    this.brainfuck.initialize(currentCode);

    // 更新UI显示
    this.ui.updateMemoryDisplay(this.brainfuck.memory, this.brainfuck.pointer);
    this.ui.updateInstructionPointer(0, this.brainfuck.code.length);
    this.ui.highlightInstruction(0);
    this.ui.updateRobotPosition(this.robot.position.x, this.robot.position.y);
    this.ui.updateRobotDirection(this.robot.direction);

    // 重新渲染迷宫
    this.maze.render();

    // 更新状态
    this.ui.updateStatus(
      `已加载关卡${this.currentLevel}: ${levelData.name}`,
      "info"
    );
    this.ui.setStoppedState();
    this.isGameRunning = false;

    // 同步关卡下拉框选中项
    this.syncLevelSelect();
  }

  // 处理代码变化
  handleCodeChange() {
    // 停止游戏执行
    this.brainfuck.stopExecution();
    this.robot.stopAnimations();

    // 重置机器人位置和朝向
    this.robot.reset();

    // 重置Brainfuck解释器状态
    this.brainfuck.initialize(""); // 使用空代码初始化，清空所有状态

    // 更新内存条显示
    this.ui.updateMemoryDisplay(this.brainfuck.memory, this.brainfuck.pointer);

    // 重置指令指针显示
    this.ui.updateInstructionPointer(0, 0);
    this.ui.highlightInstruction(0);

    // 更新机器人位置和方向显示
    this.ui.updateRobotPosition(this.robot.position.x, this.robot.position.y);
    this.ui.updateRobotDirection(this.robot.direction);

    // 更新前方方块类型显示
    const frontCellType = this.robot.getFrontCellType();
    this.ui.updateFrontCellType(frontCellType);

    // 更新状态显示
    // this.ui.updateStatus('代码已修改，游戏已重置', 'info');
    this.ui.setStoppedState();
    this.isGameRunning = false;

    // 重新渲染迷宫
    this.maze.render();

    // 显示提示消息
    // this.ui.showMessage('代码已修改，游戏状态已重置', 'info', 2000);
  }

  // 更新UI状态
  updateUIStatus() {
    const bfStatus = this.brainfuck.getStatus();
    const robotStatus = this.robot.getStatus();

    // 更新指令指针
    this.ui.updateInstructionPointer(
      bfStatus.instructionPointer,
      bfStatus.codeLength
    );

    // 高亮当前执行的指令
    this.ui.highlightInstruction(bfStatus.instructionPointer);

    // 更新前方方块类型显示
    const frontCellType = this.robot.getFrontCellType();
    this.ui.updateFrontCellType(frontCellType);

    // 更新机器人传感器输入
    this.provideSensorInput();
  }

  // 提供传感器输入给Brainfuck
  provideSensorInput() {
    // 当Brainfuck需要输入时（遇到','指令），提供前方单元格信息
    // 这里我们主动检查并设置输入缓冲区
    const frontCell = this.robot.getFrontCellType();

    // 如果Brainfuck正在等待输入，提供传感器数据
    if (
      this.brainfuck.inputBuffer.length === 0 &&
      this.brainfuck.instructionPointer < this.brainfuck.code.length
    ) {
      const nextInstruction =
        this.brainfuck.code[this.brainfuck.instructionPointer];
      if (nextInstruction === ",") {
        this.brainfuck.addInput(frontCell);
      }
    }
  }

  // 加载关卡
  loadLevel(levelData) {
    if (levelData) {
      this.maze.loadCustomMap(levelData);
      this.robot.reset();
      this.currentLevel = levelData.level;
      this.ui.showMessage(
        `已加载关卡 ${this.currentLevel} (${levelData.grid[0].length}x${levelData.grid.length})`,
        "info"
      );
      this.syncLevelSelect();
    }
  }

  // 同步下拉框选中当前关卡（若选项存在）
  syncLevelSelect() {
    const sel = document.getElementById("levelSelect");
    if (!sel) return;
    const key = "level" + this.currentLevel;
    // 如果有 auto 选项且我们确实想展示具体当前关卡，可直接设 value=key
    if ([...sel.options].some((o) => o.value === key)) {
      sel.value = key;
    }
  }

  // 根据当前组刷新解锁关卡（需要 index.html 中全局 CURRENT_GROUP_ID 与 api 函数）
  async refreshUnlockedLevels() {
    try {
      if (!window.CURRENT_GROUP_ID) {
        this.enableAllLevels();
        return;
      }
      const API_BASE = window.detectApiBase ? window.detectApiBase() : "";
      const r = await fetch(
        `${API_BASE}/api/groups/${window.CURRENT_GROUP_ID}`
      );
      if (!r.ok) {
        this.enableAllLevels();
        return;
      }
      const g = await r.json();
      const unlocked = g.unlockedLevels || [0];
      this.applyLevelLock(unlocked);
    } catch (e) {
      console.warn("刷新解锁关卡失败", e);
      this.enableAllLevels();
    }
  }

  applyLevelLock(unlocked) {
    const sel = document.getElementById("levelSelect");
    if (!sel) return;
    [...sel.options].forEach((opt) => {
      if (opt.value === "auto") return;
      const m = opt.value.match(/^level(\d+)$/);
      if (!m) return;
      const lv = Number(m[1]);
      if (unlocked.includes(lv)) {
        opt.disabled = false;
        opt.textContent = `关卡${lv}`;
      } else {
        opt.disabled = true;
        opt.textContent = `关卡${lv} (未解锁)`;
      }
    });
    // 如果当前选择的是未解锁，则切回 auto
    if (sel.value && sel.value.startsWith("level")) {
      const curLv = Number(sel.value.replace("level", ""));
      if (!unlocked.includes(curLv)) sel.value = "auto";
    }
  }

  enableAllLevels() {
    const sel = document.getElementById("levelSelect");
    if (!sel) return;
    [...sel.options].forEach((opt) => (opt.disabled = false));
  }

  // 获取游戏状态
  getGameStatus() {
    return {
      level: this.currentLevel,
      isRunning: this.isGameRunning,
      brainfuckStatus: this.brainfuck.getStatus(),
      robotStatus: this.robot.getStatus(),
      mazeData: this.maze.getMazeData(),
    };
  }

  // 模拟执行Brainfuck代码
  simulateExecution(code) {
    const MAX_INSTRUCTIONS = 100000; // 最大指令执行次数
    let instructionCount = 0;

    // 创建临时的机器人状态用于模拟
    const tempRobot = {
      position: { ...this.robot.position },
      direction: this.robot.direction,
      maze: this.maze,
    };

    // 创建临时的Brainfuck解释器状态
    const tempBF = {
      memory: new Array(30000).fill(0),
      pointer: 0,
      code: this.brainfuck.cleanCode(code),
      instructionPointer: 0,
      loopStack: [],
      inputBuffer: [],
      outputBuffer: [],
    };

    // 模拟执行循环
    while (tempBF.instructionPointer < tempBF.code.length) {
      instructionCount++;

      // 检查指令次数限制
      if (instructionCount > MAX_INSTRUCTIONS) {
        return {
          success: false,
          message: `指令执行次数超过${MAX_INSTRUCTIONS}次，可能陷入无限循环。机器人已重置。`,
        };
      }

      const instruction = tempBF.code[tempBF.instructionPointer];

      try {
        // 执行单个指令
        switch (instruction) {
          case ">": // 指针右移
            tempBF.pointer = (tempBF.pointer + 1) % tempBF.memory.length;
            break;

          case "<": // 指针左移
            tempBF.pointer =
              (tempBF.pointer - 1 + tempBF.memory.length) %
              tempBF.memory.length;
            break;

          case "+": // 当前内存单元加1
            tempBF.memory[tempBF.pointer] =
              (tempBF.memory[tempBF.pointer] + 1) % 256;
            break;

          case "-": // 当前内存单元减1
            tempBF.memory[tempBF.pointer] =
              (tempBF.memory[tempBF.pointer] - 1 + 256) % 256;
            break;

          case ".": // 输出当前内存单元的值
            tempBF.outputBuffer.push(tempBF.memory[tempBF.pointer]);
            // 处理机器人指令
            this.processRobotInstruction(
              tempBF.memory[tempBF.pointer],
              tempRobot
            );
            break;

          case ",": // 从输入读取一个值
            if (tempBF.inputBuffer.length > 0) {
              tempBF.memory[tempBF.pointer] = tempBF.inputBuffer.shift() % 256;
            } else {
              // 提供传感器输入
              const frontCell = this.maze.getFrontCell(
                tempRobot.position.x,
                tempRobot.position.y,
                tempRobot.direction
              );
              tempBF.memory[tempBF.pointer] = frontCell;
            }
            break;

          case "[": // 循环开始
            if (tempBF.memory[tempBF.pointer] === 0) {
              // 跳过整个循环
              let depth = 1;
              while (
                depth > 0 &&
                tempBF.instructionPointer < tempBF.code.length - 1
              ) {
                tempBF.instructionPointer++;
                if (tempBF.code[tempBF.instructionPointer] === "[") depth++;
                if (tempBF.code[tempBF.instructionPointer] === "]") depth--;
              }
            } else {
              tempBF.loopStack.push(tempBF.instructionPointer);
            }
            break;

          case "]": // 循环结束
            if (tempBF.loopStack.length === 0) {
              return {
                success: false,
                message: '不匹配的循环结束符"]"',
              };
            }

            if (tempBF.memory[tempBF.pointer] !== 0) {
              tempBF.instructionPointer =
                tempBF.loopStack[tempBF.loopStack.length - 1];
            } else {
              tempBF.loopStack.pop();
            }
            break;
        }

        tempBF.instructionPointer++;
      } catch (error) {
        return {
          success: false,
          message: `模拟执行错误: ${error.message}`,
        };
      }
    }

    return {
      success: true,
      finalPosition: { ...tempRobot.position },
      finalDirection: tempRobot.direction,
      instructionCount: instructionCount,
      finalBFState: {
        memory: [...tempBF.memory],
        pointer: tempBF.pointer,
        instructionPointer: tempBF.instructionPointer,
        outputBuffer: [...tempBF.outputBuffer],
      },
    };
  }

  // 处理机器人指令（模拟版本）
  processRobotInstruction(output, tempRobot) {
    switch (output) {
      case 1: // 左转
        tempRobot.direction = (tempRobot.direction - 1 + 4) % 4;
        break;
      case 2: // 前进
        this.simulateMoveForward(tempRobot);
        break;
      case 3: // 右转
        tempRobot.direction = (tempRobot.direction + 1) % 4;
        break;
      case 4: // 不动
        // 什么都不做
        break;
    }
  }

  // 模拟前进（不播放动画）
  simulateMoveForward(tempRobot) {
    const frontCell = this.maze.getFrontCell(
      tempRobot.position.x,
      tempRobot.position.y,
      tempRobot.direction
    );

    // 检查是否可以前进
    if (frontCell === 1) {
      // 墙
      return; // 被阻挡，不移动
    }

    // 计算目标位置
    let targetX = tempRobot.position.x;
    let targetY = tempRobot.position.y;

    switch (tempRobot.direction) {
      case 0: // 北
        targetY--;
        break;
      case 1: // 东
        targetX++;
        break;
      case 2: // 南
        targetY++;
        break;
      case 3: // 西
        targetX--;
        break;
    }

    // 立即移动（不播放动画）
    tempRobot.position.x = targetX;
    tempRobot.position.y = targetY;
  }

  // 等待动画完成
  waitForAnimationCompletion() {
    return new Promise((resolve) => {
      // 如果机器人没有在移动，立即解析
      if (!this.robot.isRobotMoving()) {
        resolve();
        return;
      }

      // 根据当前动画速度设置等待时间
      const baseWaitTime = this.robot.executionSpeed || 500;
      const waitTime = Math.max(100, baseWaitTime * 1.5); // 等待时间比动画时间长一些

      // 设置超时检查
      const checkInterval = setInterval(() => {
        if (!this.robot.isRobotMoving()) {
          clearInterval(checkInterval);
          resolve();
        }
      }, 50); // 每50ms检查一次

      // 设置最大等待时间，防止无限等待
      setTimeout(() => {
        clearInterval(checkInterval);
        this.robot.stopAnimations(); // 强制停止动画
        resolve();
      }, waitTime);
    });
  }

  // 重置游戏
  resetGame() {
    this.brainfuck.stopExecution();
    this.robot.stopAnimations();
    this.robot.reset();
    this.maze.render();

    // 清空内存条和指令指针
    this.brainfuck.initialize(""); // 使用空代码初始化，清空所有状态
    this.ui.updateMemoryDisplay(this.brainfuck.memory, this.brainfuck.pointer);
    this.ui.updateInstructionPointer(0, 0);
    this.ui.highlightInstruction(0);

    this.ui.updateStatus("等待开始", "stopped");
    this.ui.setStoppedState();
    this.isGameRunning = false;

    this.updateUIStatus();
  }

  // 显示胜利页面
  showVictoryPage() {
    // 创建胜利页面模态框
    const victoryModal = document.createElement("div");
    victoryModal.innerHTML = `
            <div class="victory-overlay">
                <div class="victory-modal">
                    <h2>🎉 恭喜通关！ 🎉</h2>
                    <p>你成功完成了所有${this.currentLevel}个关卡！</p>
                    <div class="victory-stats">
                        <p>关卡完成: ${this.currentLevel} / ${this.currentLevel}</p>
                        <p>最终代码长度: ${this.brainfuck.code.length}</p>
                    </div>
                    <div class="victory-buttons">
                        <button type="button" id="restartGameBtn" class="victory-btn">重新开始游戏</button>
                        <button type="button" id="closeVictoryBtn" class="victory-btn">关闭</button>
                    </div>
                </div>
            </div>
        `;

    document.body.appendChild(victoryModal);

    // 添加事件监听
    document.getElementById("restartGameBtn").addEventListener("click", (e) => {
      e.preventDefault(); // 阻止默认行为
      this.restartGame();
      victoryModal.remove();
    });

    document
      .getElementById("closeVictoryBtn")
      .addEventListener("click", (e) => {
        e.preventDefault(); // 阻止默认行为
        // 关闭胜利页面后，允许玩家继续游戏或重新开始
        this.isGameRunning = false;
        this.ui.setStoppedState();
        victoryModal.remove();
      });
  }

  // 重新开始游戏
  restartGame() {
    // 重置到关卡0
    this.currentLevel = 0;
    // 完全重置游戏状态
    this.resetGame();
    if (window.LevelData && window.LevelData.level0) {
      this.loadLevelWithReset(window.LevelData.level0);
    }
  }
}

// 全局游戏实例
let game;

// 页面加载完成后初始化游戏
document.addEventListener("DOMContentLoaded", function () {
  game = new BrainfuckRobotGame();
  // 初始刷新一次关卡锁定状态
  setTimeout(() => game.refreshUnlockedLevels(), 300);

  // 添加一些示例关卡数据（可以扩展为从文件加载）
  const exampleLevels = {
    level1: {
      level: 1,
      grid: [
        // 简单的示例迷宫数据
        // 这里可以添加预定义的迷宫布局
      ],
      startPos: { x: 1, y: 1 },
      endPos: { x: 30, y: 30 },
    },
  };

  // 添加键盘快捷键
  document.addEventListener("keydown", function (e) {
    if (e.ctrlKey || e.metaKey) {
      switch (e.key) {
        case "Enter": // Ctrl+Enter 开始/暂停
          if (game.isGameRunning) {
            game.pauseGame();
          } else {
            game.startGame();
          }
          break;
        case "s": // Ctrl+S 单步执行
          game.stepGame();
          break;
        case "r": // Ctrl+R 重置
          game.resetGame();
          break;
      }
    }
  });

  // 导出到全局作用域供调试使用
  window.game = game;
  window.BrainfuckRobotGame = BrainfuckRobotGame;
  // 提供刷新解锁方法供外部调用（groupSelect change 时）
  window.__refreshUnlockedLevels = () => game.refreshUnlockedLevels();

  console.log("Brainfuck机器人迷宫游戏已初始化！");
});
