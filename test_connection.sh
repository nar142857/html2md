#!/bin/bash

# 设置变量
HOST="47.101.210.21"
USER="ecs-user"
echo "请输入密码："
read -s PASSWORD

# 安装 sshpass（如果需要）
if ! command -v sshpass &> /dev/null; then
    echo "正在安装 sshpass..."
    sudo apt-get update && sudo apt-get install -y sshpass
fi

# 测试连接
echo "正在测试 SSH 连接..."
if sshpass -p "$PASSWORD" ssh -o StrictHostKeyChecking=no $USER@$HOST "echo '连接成功！' && pwd && ls -la"; then
    echo "测试成功！可以正常连接到服务器。"
else
    echo "测试失败！请检查用户名和密码是否正确。"
    exit 1
fi 