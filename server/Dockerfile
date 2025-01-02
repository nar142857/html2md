# 使用Node.js官方镜像作为基础镜像
FROM node:18-alpine

# 设置工作目录
WORKDIR /app

# 创建日志目录
RUN mkdir -p /app/logs

# 复制package.json和package-lock.json
COPY package*.json ./

# 安装依赖，使用 npm ci 确保版本一致性
RUN npm ci --production

# 复制源代码
COPY . .

# 设置环境变量
ENV NODE_ENV=production \
    PORT=7001 \
    ALLOWED_ORIGINS=http://47.101.210.21

# 设置日志目录权限
RUN chown -R node:node /app/logs

# 切换到非root用户
USER node

# 暴露端口
EXPOSE 7001

# 启动服务
CMD ["node", "src/server.js"] 