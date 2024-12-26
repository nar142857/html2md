# 使用Node.js官方镜像作为基础镜像
FROM node:16-alpine

# 设置工作目录
WORKDIR /app

# 复制package.json和package-lock.json
COPY package*.json ./

# 安装依赖
RUN npm install --production

# 复制源代码
COPY src ./src

# 设置环境变量
ENV NODE_ENV=production \
    PORT=7001

# 暴露端口
EXPOSE 7001

# 启动服务
CMD ["node", "src/server.js"] 