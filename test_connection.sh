#!/bin/bash

# 设置变量
HOST="47.101.210.21"
USER="ecs-user"
echo "请输入密码："
read -s PASSWORD
echo

# 测试基本连接
echo "1. 测试基本 SSH 连接..."
if sshpass -p "$PASSWORD" ssh -o StrictHostKeyChecking=no -v $USER@$HOST "echo '连接成功！'"; then
    echo "基本连接测试成功！"
else
    echo "基本连接测试失败！错误代码：$?"
    exit 1
fi

# 测试目录创建
echo -e "\n2. 测试创建目录..."
if sshpass -p "$PASSWORD" ssh -o StrictHostKeyChecking=no $USER@$HOST "mkdir -p ~/test_dir && echo '目录创建成功！' && rm -rf ~/test_dir"; then
    echo "目录创建测试成功！"
else
    echo "目录创建测试失败！错误代码：$?"
    exit 1
fi

# 测试文件传输
echo -e "\n3. 测试文件传输..."
echo "test content" > test_file.txt
if sshpass -p "$PASSWORD" scp -o StrictHostKeyChecking=no test_file.txt $USER@$HOST:~/test_file.txt; then
    echo "文件传输测试成功！"
    # 清理测试文件
    sshpass -p "$PASSWORD" ssh -o StrictHostKeyChecking=no $USER@$HOST "rm ~/test_file.txt"
    rm test_file.txt
else
    echo "文件传输测试失败！错误代码：$?"
    rm test_file.txt
    exit 1
fi

# 测试 Docker 权限
echo -e "\n4. 测试 Docker 权限..."
if sshpass -p "$PASSWORD" ssh -o StrictHostKeyChecking=no $USER@$HOST "docker ps"; then
    echo "Docker 权限测试成功！"
else
    echo "Docker 权限测试失败！错误代码：$?"
    echo "请确保用户在 docker 组中，运行: sudo usermod -aG docker $USER"
    exit 1
fi

echo -e "\n所有测试完成！服务器配置正常。" 