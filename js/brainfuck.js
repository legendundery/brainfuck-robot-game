// Brainfuck解释器类
class BrainfuckInterpreter {
    constructor() {
        this.memory = new Array(30000).fill(0); // 30000字节内存
        this.pointer = 0; // 内存指针
        this.code = ''; // Brainfuck代码
        this.instructionPointer = 0; // 指令指针
        this.inputBuffer = []; // 输入缓冲区
        this.outputBuffer = []; // 输出缓冲区
        this.loopStack = []; // 循环栈
        this.isRunning = false; // 运行状态
        this.executionSpeed = 500; // 执行速度（毫秒）
        this.executionTimer = null; // 执行定时器
        
        // 回调函数
        this.onMemoryUpdate = null;
        this.onOutput = null;
        this.onStatusChange = null;
    }

    // 初始化解释器
    initialize(code, input = []) {
        this.memory = new Array(30000).fill(0);
        this.pointer = 0;
        this.code = this.cleanCode(code);
        this.instructionPointer = 0;
        this.inputBuffer = [...input];
        this.outputBuffer = [];
        this.loopStack = [];
        this.isRunning = false;
        
        if (this.onMemoryUpdate) {
            this.onMemoryUpdate(this.memory, this.pointer);
        }
    }

    // 清理代码，只保留有效的Brainfuck字符
    cleanCode(code) {
        return code.replace(/[^><+\-.,[\]]/g, '');
    }

    // 设置执行速度
    setSpeed(speed) {
        this.executionSpeed = speed;
        if (this.isRunning && this.executionTimer) {
            this.stopExecution();
            this.startExecution();
        }
    }

    // 开始执行
    startExecution() {
        if (this.isRunning) return;
        
        this.isRunning = true;
        if (this.onStatusChange) {
            this.onStatusChange('running');
        }
        
        this.executeStep();
    }

    // 暂停执行
    pauseExecution() {
        this.isRunning = false;
        if (this.executionTimer) {
            clearTimeout(this.executionTimer);
            this.executionTimer = null;
        }
        if (this.onStatusChange) {
            this.onStatusChange('paused');
        }
    }

    // 继续执行
    continueExecution() {
        if (this.isRunning) return;
        
        this.isRunning = true;
        if (this.onStatusChange) {
            this.onStatusChange('running');
        }
        
        this.executeStep();
    }

    // 停止执行
    stopExecution() {
        this.isRunning = false;
        if (this.executionTimer) {
            clearTimeout(this.executionTimer);
            this.executionTimer = null;
        }
        if (this.onStatusChange) {
            this.onStatusChange('stopped');
        }
    }

    // 单步执行
    stepExecution() {
        if (this.isRunning) return;
        
        this.executeInstruction();
        
        // 在单步执行后更新UI状态
        if (window.game && window.game.updateUIStatus) {
            window.game.updateUIStatus();
        }
    }

    // 执行单个指令
    executeInstruction() {
        if (this.instructionPointer >= this.code.length) {
            this.stopExecution();
            if (this.onStatusChange) {
                this.onStatusChange('completed');
            }
            return;
        }

        const instruction = this.code[this.instructionPointer];
        
        try {
            switch (instruction) {
                case '>': // 指针右移
                    this.pointer = (this.pointer + 1) % this.memory.length;
                    break;
                    
                case '<': // 指针左移
                    this.pointer = (this.pointer - 1 + this.memory.length) % this.memory.length;
                    break;
                    
                case '+': // 当前内存单元加1
                    this.memory[this.pointer] = (this.memory[this.pointer] + 1) % 256;
                    break;
                    
                case '-': // 当前内存单元减1
                    this.memory[this.pointer] = (this.memory[this.pointer] - 1 + 256) % 256;
                    break;
                    
                case '.': // 输出当前内存单元的值
                    this.outputBuffer.push(this.memory[this.pointer]);
                    if (this.onOutput) {
                        this.onOutput(this.memory[this.pointer]);
                    }
                    break;
                    
                case ',': // 从输入读取一个值
                    if (this.inputBuffer.length > 0) {
                        this.memory[this.pointer] = this.inputBuffer.shift() % 256;
                    } else {
                        this.memory[this.pointer] = 0; // 如果没有输入，设为0
                    }
                    break;
                    
                case '[': // 循环开始
                    if (this.memory[this.pointer] === 0) {
                        // 跳过整个循环
                        let depth = 1;
                        while (depth > 0 && this.instructionPointer < this.code.length - 1) {
                            this.instructionPointer++;
                            if (this.code[this.instructionPointer] === '[') depth++;
                            if (this.code[this.instructionPointer] === ']') depth--;
                        }
                    } else {
                        this.loopStack.push(this.instructionPointer);
                    }
                    break;
                    
                case ']': // 循环结束
                    if (this.loopStack.length === 0) {
                        throw new Error('不匹配的循环结束符"]"');
                    }
                    
                    if (this.memory[this.pointer] !== 0) {
                        this.instructionPointer = this.loopStack[this.loopStack.length - 1];
                    } else {
                        this.loopStack.pop();
                    }
                    break;
            }
            
            this.instructionPointer++;
            
            // 更新内存显示 - 在所有指令执行后都调用
            if (this.onMemoryUpdate) {
                this.onMemoryUpdate(this.memory, this.pointer);
            }
            
        } catch (error) {
            this.stopExecution();
            if (this.onStatusChange) {
                this.onStatusChange('error', error.message);
            }
            throw error;
        }
    }

    // 执行步骤（用于连续执行）
    executeStep() {
        if (!this.isRunning) return;
        
        this.executeInstruction();
        
        // 在所有指令执行后更新UI状态
        if (window.game && window.game.updateUIStatus) {
            window.game.updateUIStatus();
        }
        
        if (this.isRunning && this.instructionPointer < this.code.length) {
            this.executionTimer = setTimeout(() => {
                this.executeStep();
            }, this.executionSpeed);
        } else if ( this.instructionPointer >= this.code.length ){
            // this.stopExecution();
            this.isRunning = false;
            if (this.executionTimer) {
                clearTimeout(this.executionTimer);
                this.executionTimer = null;
            }
            if (this.onStatusChange) {
                this.onStatusChange('completed');
            }
        } else {
            this.stopExecution();
        }
    }

    // 添加输入
    addInput(value) {
        this.inputBuffer.push(value);
    }

    // 获取输出
    getOutput() {
        return this.outputBuffer.shift();
    }

    // 获取所有输出
    getAllOutput() {
        return [...this.outputBuffer];
    }

    // 清空输出缓冲区
    clearOutput() {
        this.outputBuffer = [];
    }

    // 获取当前状态信息
    getStatus() {
        return {
            memory: [...this.memory],
            pointer: this.pointer,
            instructionPointer: this.instructionPointer,
            codeLength: this.code.length,
            isRunning: this.isRunning,
            outputBuffer: [...this.outputBuffer],
            inputBuffer: [...this.inputBuffer]
        };
    }

    // 设置回调函数
    setCallbacks(callbacks) {
        if (callbacks.onMemoryUpdate) {
            this.onMemoryUpdate = callbacks.onMemoryUpdate;
        }
        if (callbacks.onOutput) {
            this.onOutput = callbacks.onOutput;
        }
        if (callbacks.onStatusChange) {
            this.onStatusChange = callbacks.onStatusChange;
        }
    }
}

// 导出到全局作用域
window.BrainfuckInterpreter = BrainfuckInterpreter;
