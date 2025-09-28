// 机器人控制类
class RobotController {
  constructor(mazeEngine) {
    this.maze = mazeEngine;
    this.position = { ...mazeEngine.startPos };
    this.direction = 0; // 0: 北, 1: 东, 2: 南, 3: 西
    this.isMoving = false;
    this.moveAnimation = null;
    this.executionSpeed = 500; // 默认执行速度（毫秒）

    // 回调函数
    this.onPositionChange = null;
    this.onDirectionChange = null;
    this.onAction = null;
  }

  // 重置机器人状态
  reset() {
    this.position = { ...this.maze.startPos };
    this.direction = 0;
    this.isMoving = false;

    if (this.moveAnimation) {
      clearTimeout(this.moveAnimation);
      this.moveAnimation = null;
    }

    if (this.onPositionChange) {
      this.onPositionChange(this.position);
    }
    if (this.onDirectionChange) {
      this.onDirectionChange(this.direction);
    }

    this.maze.setRobotPosition(
      this.position.x,
      this.position.y,
      this.direction
    );
  }

  // 设置执行速度
  setExecutionSpeed(speed) {
    this.executionSpeed = speed;
  }

  // 获取机器人前方单元格类型（用于Brainfuck输入）
  getFrontCellType() {
    return this.maze.getFrontCell(
      this.position.x,
      this.position.y,
      this.direction
    );
  }

  // 处理Brainfuck输出指令
  processOutput(output) {
    // 如果机器人正在移动，等待移动完成
    if (this.isMoving) {
      // 延迟处理，等待移动完成
      setTimeout(() => {
        this.processOutput(output);
      }, 10);
      return;
    }

    switch (output) {
      case 1: // 左转
        this.turnLeft();
        break;
      case 2: // 前进
        this.moveForward();
        break;
      case 3: // 右转
        this.turnRight();
        break;
      case 4: // 不动
        // 什么都不做
        break;
      default:
        console.warn(`未知的机器人指令: ${output}`);
    }
  }

  // 左转
  turnLeft() {
    this.direction = (this.direction - 1 + 4) % 4;

    if (this.onDirectionChange) {
      this.onDirectionChange(this.direction);
    }
    if (this.onAction) {
      this.onAction("turnLeft");
    }

    // 渲染迷宫，传递当前方向
    this.maze.render(this.direction);
  }

  // 右转
  turnRight() {
    this.direction = (this.direction + 1) % 4;

    if (this.onDirectionChange) {
      this.onDirectionChange(this.direction);
    }
    if (this.onAction) {
      this.onAction("turnRight");
    }

    // 渲染迷宫，传递当前方向
    this.maze.render(this.direction);
  }

  // 前进
  moveForward() {
    if (this.isMoving) return;

    const frontCell = this.getFrontCellType();

    // 检查是否可以前进
    if (frontCell === 1) {
      // 墙
      if (this.onAction) {
        this.onAction("blocked");
      }
      return;
    }

    this.isMoving = true;

    // 计算目标位置
    let targetX = this.position.x;
    let targetY = this.position.y;

    switch (this.direction) {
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

    // --- 语义修正: 先更新逻辑位置, 再做动画插值 ---
    // 之前: 逻辑位置在动画结束时才更新 -> 如果下一条 Brainfuck 指令立即读取传感器(逗号 ,)，
    // 获取到的仍是旧位置前方的格子, 与 fastForward 模拟(立即移动)不一致, 造成两种模式结果不同。
    // 现在: 先更新 this.position, 使后续 sensor/frontCell 查询与快进模拟保持一致; 动画仅做视觉插值。
    const startX = this.position.x;
    const startY = this.position.y;
    this.position.x = targetX;
    this.position.y = targetY;
    // 立即同步一次(用于 UI / 传感器读取的一致性)
    this.maze.setRobotPosition(
      this.position.x,
      this.position.y,
      this.direction
    );
    if (this.onPositionChange) {
      this.onPositionChange(this.position);
    }
    // 使用带起止点的动画函数进行视觉过渡
    this.animateMoveImmediate(startX, startY, targetX, targetY);
  }

  // 视觉移动动画（逻辑位置已提前更新）
  animateMoveImmediate(startX, startY, targetX, targetY) {
    // 根据执行速度调整动画持续时间
    const baseDuration = 300; // 基础动画持续时间（毫秒）
    const speedFactor = Math.max(50, this.executionSpeed) / 500; // 速度因子
    const duration = Math.max(50, baseDuration * speedFactor);
    const steps = Math.max(3, Math.floor(duration / 30));
    let currentStep = 0;

    const animate = () => {
      currentStep++;
      const progress = currentStep / steps;
      const currentX = startX + (targetX - startX) * progress;
      const currentY = startY + (targetY - startY) * progress;
      // 使用插值位置进行渲染
      this.maze.robotPos = { x: currentX, y: currentY };
      this.maze.render(this.direction);
      if (currentStep < steps) {
        this.moveAnimation = setTimeout(animate, duration / steps);
      } else {
        // 动画结束
        this.isMoving = false;
        this.moveAnimation = null;
        // 最终位置已在 moveForward 中设置, 这里再强制一次确保一致
        this.maze.setRobotPosition(targetX, targetY, this.direction);
        if (this.onAction) {
          this.onAction("move");
        }
        if (this.maze.isAtEnd()) {
          if (this.onAction) {
            this.onAction("reachedEnd");
          }
        }
      }
    };
    animate();
  }

  // 获取机器人位置
  getPosition() {
    return { ...this.position };
  }

  // 获取机器人方向
  getDirection() {
    return this.direction;
  }

  // 获取方向名称
  getDirectionName() {
    const directions = ["北", "东", "南", "西"];
    return directions[this.direction];
  }

  // 检查是否在移动
  isRobotMoving() {
    return this.isMoving;
  }

  // 停止所有动画
  stopAnimations() {
    if (this.moveAnimation) {
      clearTimeout(this.moveAnimation);
      this.moveAnimation = null;
      this.isMoving = false;

      // 确保位置正确，保持当前方向
      this.maze.setRobotPosition(
        this.position.x,
        this.position.y,
        this.direction
      );
    }
  }

  // 设置回调函数
  setCallbacks(callbacks) {
    if (callbacks.onPositionChange) {
      this.onPositionChange = callbacks.onPositionChange;
    }
    if (callbacks.onDirectionChange) {
      this.onDirectionChange = callbacks.onDirectionChange;
    }
    if (callbacks.onAction) {
      this.onAction = callbacks.onAction;
    }
  }

  // 获取机器人状态信息
  getStatus() {
    return {
      position: { ...this.position },
      direction: this.direction,
      directionName: this.getDirectionName(),
      isMoving: this.isMoving,
      frontCell: this.getFrontCellType(),
    };
  }
}

// 导出到全局作用域
window.RobotController = RobotController;
