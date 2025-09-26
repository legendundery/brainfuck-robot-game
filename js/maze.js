// 迷宫引擎类
class MazeEngine {
    constructor(canvasId) {
        this.canvas = document.getElementById(canvasId);
        this.ctx = this.canvas.getContext('2d');
        
        // 默认迷宫数据（空迷宫）
        this.size = 1;
        this.cellSize = this.canvas.width / this.size;
        
        // 迷宫数据
        this.grid = [];
        this.startPos = { x: 0, y: 0 };
        this.endPos = { x: 0, y: 0 };
        this.robotPos = { x: 0, y: 0 };
        
        // 初始化空迷宫
        this.initializeEmptyMaze();
    }

    // 初始化空迷宫
    initializeEmptyMaze() {
        this.grid = [[0]]; // 1x1的空网格
        this.startPos = { x: 0, y: 0 };
        this.endPos = { x: 0, y: 0 };
        this.robotPos = { ...this.startPos };
    }

    // 加载自定义地图（主要方法）
    loadCustomMap(mapData) {
        if (mapData && mapData.grid && mapData.startPos && mapData.endPos) {
            // 动态调整迷宫尺寸
            const gridHeight = mapData.grid.length;
            const gridWidth = mapData.grid[0] ? mapData.grid[0].length : 0;
            
            if (gridHeight > 0 && gridWidth > 0) {
                // 存储实际的网格尺寸（支持矩形地图）
                this.gridWidth = gridWidth;
                this.gridHeight = gridHeight;
                this.size = Math.max(gridWidth, gridHeight); // 用于兼容性
                
                // 直接使用配置文件中的网格数据
                this.grid = mapData.grid;
                this.startPos = mapData.startPos;
                this.endPos = mapData.endPos;
                this.robotPos = { ...this.startPos };
                
                // 调整Canvas大小以保持单元格大小合适
                this.adjustCanvasSize();
                this.render();
                
                console.log(`已加载迷宫: ${gridWidth}x${gridHeight}, 起点: (${this.startPos.x},${this.startPos.y}), 终点: (${this.endPos.x},${this.endPos.y})`);
            }
        } else {
            console.warn('无效的地图数据格式');
        }
    }

    // 调整Canvas大小以保持合适的单元格大小
    adjustCanvasSize() {
        const maxCanvasSize = 800; // 进一步增大最大Canvas尺寸
        const minCellSize = 40; // 增大最小单元格尺寸
        
        // 计算合适的Canvas大小，确保单元格足够大
        const idealCanvasSize = Math.min(maxCanvasSize, this.size * minCellSize);
        
        // 设置Canvas尺寸
        this.canvas.width = idealCanvasSize;
        this.canvas.height = idealCanvasSize;
        
        // 重新计算单元格大小
        this.cellSize = idealCanvasSize / this.size;
        
        console.log(`Canvas尺寸: ${idealCanvasSize}x${idealCanvasSize}, 单元格大小: ${this.cellSize}`);
    }

    // 获取前方单元格类型（用于机器人输入）
    getFrontCell(robotX, robotY, direction) {
        let frontX = robotX, frontY = robotY;
        
        switch (direction) {
            case 0: // 北
                frontY--;
                break;
            case 1: // 东
                frontX++;
                break;
            case 2: // 南
                frontY++;
                break;
            case 3: // 西
                frontX--;
                break;
        }
        
        // 检查边界（使用实际网格尺寸）
        const gridWidth = this.gridWidth || this.size;
        const gridHeight = this.gridHeight || this.size;
        
        if (frontX < 0 || frontX >= gridWidth || frontY < 0 || frontY >= gridHeight) {
            return 1; // 墙（边界）
        }
        
        const cellType = this.grid[frontY][frontX];
        
        switch (cellType) {
            case 1: // 墙
                return 1;
            case 3: // 终点
                return 2;
            case 0: // 路径
            case 2: // 起点（也视为路径）
                return 0;
            default:
                return 1; // 其他情况视为墙
        }
    }

    // 检查位置是否可以移动
    canMoveTo(x, y) {
        // 使用实际网格尺寸进行边界检查
        const gridWidth = this.gridWidth || this.size;
        const gridHeight = this.gridHeight || this.size;
        
        if (x < 0 || x >= gridWidth || y < 0 || y >= gridHeight) {
            return false;
        }
        
        return this.grid[y][x] !== 1; // 不是墙就可以移动
    }

    // 设置机器人位置
    setRobotPosition(x, y, robotDirection = 0) {
        if (this.canMoveTo(x, y)) {
            this.robotPos = { x, y };
            this.render(robotDirection);
            return true;
        }
        return false;
    }

    // 获取机器人位置
    getRobotPosition() {
        return { ...this.robotPos };
    }

    // 检查是否到达终点
    isAtEnd() {
        return this.robotPos.x === this.endPos.x && this.robotPos.y === this.endPos.y;
    }

    // 渲染迷宫
    render(robotDirection = 0) {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        
        // 使用实际的网格尺寸进行渲染（支持矩形地图）
        const renderWidth = this.gridWidth || this.size;
        const renderHeight = this.gridHeight || this.size;
        
        for (let y = 0; y < renderHeight; y++) {
            for (let x = 0; x < renderWidth; x++) {
                // 只渲染实际存在的网格单元格
                if (y < this.grid.length && x < this.grid[y].length) {
                    this.drawCell(x, y, this.grid[y][x]);
                } else {
                    // 对于超出实际网格的区域，绘制为墙
                    this.drawCell(x, y, 1);
                }
            }
        }
        
        // 绘制机器人，传递方向信息
        this.drawRobot(robotDirection);
    }

    // 绘制单个单元格
    drawCell(x, y, cellType) {
        const pixelX = x * this.cellSize;
        const pixelY = y * this.cellSize;
        
        this.ctx.fillStyle = this.getCellColor(cellType);
        this.ctx.fillRect(pixelX, pixelY, this.cellSize, this.cellSize);
        
        // 绘制网格线
        this.ctx.strokeStyle = '#cbd5e0';
        this.ctx.lineWidth = 1;
        this.ctx.strokeRect(pixelX, pixelY, this.cellSize, this.cellSize);
    }

    // 获取单元格颜色
    getCellColor(cellType) {
        switch (cellType) {
            case 0: return '#f7fafc'; // 路径 - 浅灰色
            case 1: return '#2d3748'; // 墙 - 深灰色
            case 2: return '#48bb78'; // 起点 - 绿色
            case 3: return '#ed8936'; // 终点 - 橙色
            default: return '#e2e8f0'; // 默认 - 灰色
        }
    }

    // 绘制机器人
    drawRobot(robotDirection = 0) {
        const pixelX = this.robotPos.x * this.cellSize + this.cellSize / 2;
        const pixelY = this.robotPos.y * this.cellSize + this.cellSize / 2;
        const radius = this.cellSize / 3;
        
        // 绘制机器人身体
        this.ctx.fillStyle = '#4299e1';
        this.ctx.beginPath();
        this.ctx.arc(pixelX, pixelY, radius, 0, Math.PI * 2);
        this.ctx.fill();
        
        // 绘制机器人方向指示器
        this.ctx.strokeStyle = '#ffffff';
        this.ctx.lineWidth = 2;
        
        // 根据方向计算指示器终点坐标
        let endX = pixelX;
        let endY = pixelY;
        
        switch (robotDirection) {
            case 0: // 北
                endY = pixelY - radius * 0.7;
                break;
            case 1: // 东
                endX = pixelX + radius * 0.7;
                break;
            case 2: // 南
                endY = pixelY + radius * 0.7;
                break;
            case 3: // 西
                endX = pixelX - radius * 0.7;
                break;
        }
        
        this.ctx.beginPath();
        this.ctx.moveTo(pixelX, pixelY);
        this.ctx.lineTo(endX, endY);
        this.ctx.stroke();
    }

    // 重置迷宫
    reset() {
        this.robotPos = { ...this.startPos };
        this.render();
    }

    // 获取迷宫数据（用于保存）
    getMazeData() {
        return {
            grid: this.grid.map(row => [...row]),
            startPos: { ...this.startPos },
            endPos: { ...this.endPos },
            size: this.size
        };
    }

    // 验证迷宫配置是否有效
    validateMazeConfig() {
        if (!this.grid || this.grid.length === 0) {
            return { valid: false, error: '迷宫网格为空' };
        }
        
        if (!this.startPos || !this.endPos) {
            return { valid: false, error: '起点或终点未定义' };
        }
        
        // 检查起点是否在网格内且是路径
        if (this.startPos.y >= this.grid.length || this.startPos.x >= this.grid[0].length) {
            return { valid: false, error: '起点超出网格范围' };
        }
        
        if (this.grid[this.startPos.y][this.startPos.x] !== 2) {
            return { valid: false, error: '起点位置不是起点标记(2)' };
        }
        
        // 检查终点是否在网格内且是终点
        if (this.endPos.y >= this.grid.length || this.endPos.x >= this.grid[0].length) {
            return { valid: false, error: '终点超出网格范围' };
        }
        
        if (this.grid[this.endPos.y][this.endPos.x] !== 3) {
            return { valid: false, error: '终点位置不是终点标记(3)' };
        }
        
        return { valid: true };
    }
}

// 导出到全局作用域
window.MazeEngine = MazeEngine;
