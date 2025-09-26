#!/bin/bash

# 云服务器部署脚本
# 使用方法: chmod +x deploy.sh && ./deploy.sh

echo "🚀 开始部署 Brainfuck 机器人迷宫游戏..."

# 1. 更新系统包
echo "📦 更新系统包..."
sudo apt update && sudo apt upgrade -y

# 2. 安装 Node.js (如果未安装)
if ! command -v node &> /dev/null; then
    echo "📦 安装 Node.js..."
    curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
    sudo apt-get install -y nodejs
fi

# 3. 安装 PM2 (如果未安装)
if ! command -v pm2 &> /dev/null; then
    echo "📦 安装 PM2..."
    sudo npm install -g pm2
fi

# 4. 安装依赖
echo "📦 安装项目依赖..."
npm install

# 5. 创建必要的目录
echo "📁 创建必要目录..."
mkdir -p logs
mkdir -p data

# 6. 设置环境变量
echo "🔧 配置环境变量..."
cp .env.production .env

# 7. 启动应用
echo "🚀 启动应用..."
pm2 start ecosystem.config.js --env production

# 8. 保存 PM2 配置
echo "💾 保存 PM2 配置..."
pm2 save
pm2 startup

# 9. 设置防火墙规则 (如果需要)
echo "🔥 配置防火墙..."
sudo ufw allow 3001/tcp

echo "✅ 部署完成！"
echo "🌐 访问地址: http://YOUR_SERVER_IP:3001"
echo "📊 查看日志: pm2 logs brainfuck-robot-game"
echo "📈 查看状态: pm2 status"
echo "🔄 重启应用: pm2 restart brainfuck-robot-game"