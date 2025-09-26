// 用户界面控制类
class UIController {
  constructor() {
    this.codeEditor = null;
    this.memoryCells = document.getElementById("memoryCells");
    this.memoryPointer = document.getElementById("memoryPointer");
    this.robotPos = document.getElementById("robotPos");
    this.robotDir = document.getElementById("robotDir");
    this.execStatus = document.getElementById("execStatus");
    this.instrPointer = document.getElementById("instrPointer");

    // 控制按钮
    this.startBtn = document.getElementById("startBtn");
    this.fastForwardBtn = document.getElementById("fastForwardBtn");
    this.pauseBtn = document.getElementById("pauseBtn");
    this.stepBtn = document.getElementById("stepBtn");
    this.speedSelect = document.getElementById("speedSelect");

    // 初始化UI
    this.initializeUI();
  }

  // 初始化用户界面
  initializeUI() {
    this.initializeCodeEditor();
    this.initializeMemoryDisplay();
    this.initializeControls();
    this.updateStatus("等待开始", "stopped");
  }

  // 初始化代码编辑器
  initializeCodeEditor() {
    const textarea = document.getElementById("codeEditor");
    this.codeEditor = CodeMirror.fromTextArea(textarea, {
      mode: "brainfuck",
      theme: "monokai",
      lineNumbers: true,
      indentUnit: 4,
      smartIndent: true,
      matchBrackets: true,
      autoCloseBrackets: true,
      extraKeys: {
        "Ctrl-Space": "autocomplete",
      },
    });

    // 设置代码变化监听
    this.codeEditor.on("change", () => {
      if (this.onCodeChange) {
        this.onCodeChange();
      }
    });

    // 设置默认代码示例
    this.setDefaultCode();
  }

  // 设置默认代码示例
  setDefaultCode() {
    const defaultCode = `// Brainfuck机器人迷宫！
// 加号： 增加内存中该单元的值
// 减号： 减少内存中该单元的值
// 左尖尖： 指针向左移动
// 右尖尖： 指针向右移动
// 左方括号： 如果当前内存不为0，就循环开始
// 右方括号： 如果当前内存为0，就循环结束
// 句号： 输出当前内存单元的值
//   使用以下指令控制机器人:
//   *  输出1：左转
//   *  输出2：前进  
//   *  输出3：右转
//   *  输出0/4：不动
// 逗号： 将当前看到的东西存入内存中
//   你可以从地图上读到这些东西哦
//   *  输入0：前方是空的
//   *  输入1：前方有障碍物
//   *  输入2：前方是终点

// 写下代码去通关吧
+..+......-.+......
// 每一关需要的代码可能会不一样的哦！
`;

    this.codeEditor.setValue(defaultCode);
  }

  // 初始化内存显示
  initializeMemoryDisplay() {
    this.updateMemoryDisplay(new Array(50).fill(0), 0); // 初始显示前50个内存单元
  }

  // 更新内存显示
  updateMemoryDisplay(memory, pointer) {
    // 清空现有内存显示
    this.memoryCells.innerHTML = "";

    // 显示前100个内存单元（可根据需要调整）
    const displayCount = 100;
    for (let i = 0; i < Math.min(displayCount, memory.length); i++) {
      const cell = document.createElement("div");
      cell.className = "memory-cell";
      if (i === pointer) {
        cell.classList.add("active");
      }
      cell.textContent = memory[i];
      cell.title = `内存地址 ${i}: 值 ${memory[i]}`;
      this.memoryCells.appendChild(cell);
    }

    // 更新内存指针位置
    const cellWidth = 32; // 每个内存单元的宽度（包括间距）
    const pointerPosition = pointer * cellWidth;
    this.memoryPointer.style.left = `${pointerPosition}px`;
  }

  // 初始化控制按钮
  initializeControls() {
    // 开始/继续按钮 - 根据状态决定功能
    this.startBtn.addEventListener("click", (e) => {
      e.preventDefault(); // 阻止默认行为
      // 根据按钮文本决定功能
      if (this.startBtn.textContent === "开始") {
        if (this.onStart) {
          this.onStart();
        }
      } else if (this.startBtn.textContent === "继续") {
        if (this.onContinue) {
          this.onContinue();
        }
      }
    });

    // 快进按钮
    this.fastForwardBtn.addEventListener("click", (e) => {
      e.preventDefault(); // 阻止默认行为
      if (this.onFastForward) {
        this.onFastForward();
      }
    });

    // 暂停/重置按钮 - 根据状态决定功能
    this.pauseBtn.addEventListener("click", (e) => {
      e.preventDefault(); // 阻止默认行为
      // 根据按钮文本决定功能
      if (this.pauseBtn.textContent === "暂停") {
        if (this.onPause) {
          this.onPause();
        }
      } else if (this.pauseBtn.textContent === "重置") {
        if (this.onReset) {
          this.onReset();
        }
      }
    });

    // 单步执行按钮
    this.stepBtn.addEventListener("click", (e) => {
      e.preventDefault(); // 阻止默认行为
      if (this.onStep) {
        this.onStep();
      }
    });

    // 速度选择
    this.speedSelect.addEventListener("change", (e) => {
      e.preventDefault(); // 阻止默认行为
      if (this.onSpeedChange) {
        this.onSpeedChange(parseInt(e.target.value));
      }
    });

    // 初始禁用暂停按钮
    this.setButtonState("pause", false);
  }

  // 更新状态显示
  updateStatus(status, type = "info") {
    this.execStatus.textContent = status;
    this.execStatus.className = "";

    switch (type) {
      case "running":
        this.execStatus.classList.add("success");
        break;
      case "paused":
        this.execStatus.classList.add("warning");
        break;
      case "error":
        this.execStatus.classList.add("error");
        break;
      case "completed":
        this.execStatus.classList.add("success");
        break;
    }
  }

  // 更新机器人位置显示
  updateRobotPosition(x, y) {
    this.robotPos.textContent = `(${x},${y})`;
  }

  // 更新机器人方向显示
  updateRobotDirection(direction) {
    const directions = ["北", "东", "南", "西"];
    this.robotDir.textContent = directions[direction] || "未知";
  }

  // 更新前方方块类型显示
  updateFrontCellType(cellType) {
    const frontCellElement = document.getElementById("frontCellType");
    if (frontCellElement) {
      frontCellElement.textContent = cellType;
    }
  }

  // 更新指令指针显示
  updateInstructionPointer(pointer, totalLength) {
    this.instrPointer.textContent = `${pointer}/${totalLength}`;
  }

  // 设置按钮状态
  setButtonState(button, enabled) {
    const buttons = {
      start: this.startBtn,
      fastForward: this.fastForwardBtn,
      pause: this.pauseBtn,
      step: this.stepBtn,
    };

    if (buttons[button]) {
      buttons[button].disabled = !enabled;
    }
  }

  // 设置暂停状态下的按钮
  setPausedState() {
    // 开始按钮变为继续按钮
    this.startBtn.textContent = "继续";
    this.startBtn.disabled = false;

    // 暂停按钮变为重置按钮
    this.pauseBtn.textContent = "重置";
    this.pauseBtn.disabled = false;

    // 禁用快进和单步执行按钮
    this.fastForwardBtn.disabled = false;
    this.stepBtn.disabled = false;
  }

  // 设置运行状态下的按钮
  setRunningState() {
    // 开始按钮变为开始按钮
    this.startBtn.textContent = "开始";
    this.startBtn.disabled = true;

    // 暂停按钮变为暂停按钮
    this.pauseBtn.textContent = "暂停";
    this.pauseBtn.disabled = false;

    // 启用快进和单步执行按钮
    this.fastForwardBtn.disabled = false;
    this.stepBtn.disabled = false;
  }

  // 设置停止状态下的按钮
  setStoppedState() {
    // 开始按钮变为开始按钮
    this.startBtn.textContent = "开始";
    this.startBtn.disabled = false;

    // 暂停按钮变为暂停按钮
    this.pauseBtn.textContent = "暂停";
    this.pauseBtn.disabled = true;

    // 启用快进和单步执行按钮
    this.fastForwardBtn.disabled = false;
    this.stepBtn.disabled = false;
  }

  // 设置所有按钮状态
  setAllButtonsState(enabled) {
    this.setButtonState("start", enabled);
    this.setButtonState("fastForward", enabled);
    this.setButtonState("pause", enabled);
    this.setButtonState("step", enabled);
  }

  // 获取代码编辑器内容
  getCode() {
    return this.codeEditor.getValue();
  }

  // 设置代码编辑器内容
  setCode(code) {
    this.codeEditor.setValue(code);
  }

  // 构建指令位置映射表
  buildInstructionMap(code) {
    const instructionMap = [];
    const lines = code.split("\n");
    let instructionIndex = 0;

    for (let lineIndex = 0; lineIndex < lines.length; lineIndex++) {
      const line = lines[lineIndex];
      // 查找注释开始位置
      const commentIndex = line.indexOf("//");
      // 如果是注释行，跳过整行
      if (commentIndex === 0) {
        continue;
      }
      // 如果有注释，只处理注释前的部分
      const codePart =
        commentIndex >= 0 ? line.substring(0, commentIndex) : line;

      // 处理代码部分中的每个字符
      for (let charIndex = 0; charIndex < codePart.length; charIndex++) {
        const char = codePart[charIndex];
        // 只记录有效的Brainfuck指令字符
        if ("><+-.,[]".includes(char)) {
          instructionMap.push({
            line: lineIndex,
            char: charIndex,
            globalPos: instructionIndex,
          });
          instructionIndex++;
        }
      }
    }
    return instructionMap;
  }

  // 高亮当前执行的指令（智能避开注释）
  highlightInstruction(pointer) {
    // 清除之前的高亮
    this.codeEditor.getAllMarks().forEach((mark) => mark.clear());

    // 获取原始代码
    const originalCode = this.codeEditor.getValue();

    // 构建指令映射
    const instructionMap = this.buildInstructionMap(originalCode);

    // 找到对应的原始代码位置
    if (pointer < instructionMap.length) {
      const position = instructionMap[pointer];

      // 高亮当前指令字符
      this.codeEditor.markText(
        { line: position.line, ch: position.char },
        { line: position.line, ch: position.char + 1 },
        { className: "cm-current-instruction" }
      );

      // 滚动到当前行
      this.codeEditor.scrollIntoView(
        { line: position.line, ch: position.char },
        100
      );
    }
  }

  // 显示消息
  showMessage(message, type = "info", duration = 3000) {
    // 创建消息元素
    const messageEl = document.createElement("div");
    messageEl.className = `message ${type}`;
    messageEl.textContent = message;
    messageEl.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            padding: 10px 20px;
            border-radius: 5px;
            color: white;
            z-index: 1000;
            opacity: 0;
            transition: opacity 0.3s;
        `;

    // 设置颜色
    switch (type) {
      case "success":
        messageEl.style.background = "#48bb78";
        break;
      case "error":
        messageEl.style.background = "#e53e3e";
        break;
      case "warning":
        messageEl.style.background = "#ed8936";
        break;
      default:
        messageEl.style.background = "#4299e1";
    }

    document.body.appendChild(messageEl);

    // 显示动画
    setTimeout(() => {
      messageEl.style.opacity = "1";
    }, 10);

    // 自动隐藏
    setTimeout(() => {
      messageEl.style.opacity = "0";
      setTimeout(() => {
        if (messageEl.parentNode) {
          messageEl.parentNode.removeChild(messageEl);
        }
      }, 300);
    }, duration);
  }

  // 设置回调函数
  setCallbacks(callbacks) {
    if (callbacks.onStart) {
      this.onStart = callbacks.onStart;
    }
    if (callbacks.onContinue) {
      this.onContinue = callbacks.onContinue;
    }
    if (callbacks.onPause) {
      this.onPause = callbacks.onPause;
    }
    if (callbacks.onStep) {
      this.onStep = callbacks.onStep;
    }
    if (callbacks.onFastForward) {
      this.onFastForward = callbacks.onFastForward;
    }
    if (callbacks.onSpeedChange) {
      this.onSpeedChange = callbacks.onSpeedChange;
    }
    if (callbacks.onReset) {
      this.onReset = callbacks.onReset;
    }
    if (callbacks.onCodeChange) {
      this.onCodeChange = callbacks.onCodeChange;
    }
  }
}

// 导出到全局作用域
window.UIController = UIController;
