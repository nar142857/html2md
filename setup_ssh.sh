#!/bin/bash

# 设置变量
REMOTE_HOST="47.101.210.21"
REMOTE_USER="ecs-user"
SSH_KEY_FILE="$HOME/.ssh/coding_deploy_key"

# 生成 SSH 密钥对
echo "正在生成 SSH 密钥对..."
ssh-keygen -t rsa -b 4096 -C "coding-deploy-key" -f "$SSH_KEY_FILE" -N ""

# 确保 .ssh 目录存在并且权限正确
echo "正在设置本地 .ssh 目录权限..."
mkdir -p "$HOME/.ssh"
chmod 700 "$HOME/.ssh"

# 将公钥复制到远程服务器
echo "正在将公钥复制到远程服务器..."
cat "${SSH_KEY_FILE}.pub" | ssh ${REMOTE_USER}@${REMOTE_HOST} "mkdir -p ~/.ssh && chmod 700 ~/.ssh && cat >> ~/.ssh/authorized_keys && chmod 600 ~/.ssh/authorized_keys"

# 测试 SSH 连接
echo "正在测试 SSH 连接..."
ssh -i "$SSH_KEY_FILE" -o StrictHostKeyChecking=no ${REMOTE_USER}@${REMOTE_HOST} "echo 'SSH 连接测试成功！'"

# 显示私钥内容（需要添加到 CODING 平台）
echo -e "\n请将以下私钥内容添加到 CODING 平台的凭证管理中："
echo "----------------------------------------"
cat "$SSH_KEY_FILE"
echo "----------------------------------------"

echo "设置完成！" 