#!/bin/bash

# 设置变量
DEPLOY_PATH="/www/wwwroot/html2md"
BACKUP_PATH="/www/backup/html2md"
TIMESTAMP=$(date +%Y%m%d_%H%M%S)

# 创建必要的目录
mkdir -p $DEPLOY_PATH
mkdir -p $BACKUP_PATH
mkdir -p $DEPLOY_PATH/logs

# 备份当前版本
if [ -d "$DEPLOY_PATH" ]; then
    echo "备份当前版本..."
    tar -czf "$BACKUP_PATH/backup_$TIMESTAMP.tar.gz" -C $DEPLOY_PATH .
fi

# 复制配置文件
echo "复制配置文件..."
cp nginx.conf $DEPLOY_PATH/

# 设置权限
echo "设置权限..."
chown -R www:www $DEPLOY_PATH
chmod -R 755 $DEPLOY_PATH

# 停止并删除旧容器
echo "停止旧容器..."
docker-compose down

# 构建新镜像
echo "构建新镜像..."
docker-compose build

# 启动新容器
echo "启动新容器..."
docker-compose up -d

# 检查容器状态
echo "检查容器状态..."
docker-compose ps

# 清理未使用的镜像
echo "清理未使用的镜像..."
docker image prune -f

echo "部署完成！" 