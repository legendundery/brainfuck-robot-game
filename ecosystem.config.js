// PM2 配置文件 - 用于生产环境进程管理
module.exports = {
  apps: [
    {
      name: "brainfuck-robot-game",
      script: "server.js",
      instances: 1,
      autorestart: true,
      watch: false,
      max_memory_restart: "1G",
      env: {
        NODE_ENV: "development",
      },
      env_production: {
        NODE_ENV: "production",
        // 服务器端口改为 8848，与本地开发 3001 区分
        PORT: 8848,
      },
      error_file: "./logs/err.log",
      out_file: "./logs/out.log",
      log_file: "./logs/combined.log",
      time: true,
    },
  ],
};
