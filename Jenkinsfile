// Jenkinsfile for HTML2MD Project CI/CD Pipeline

pipeline {
    // 定义构建环境，使用 Docker 容器作为构建环境
    agent {
        docker {
            // 使用 CircleCI 的官方镜像，包含 Node.js 18 和常用构建工具
            image 'cimg/node:18.19-browsers'
            // 挂载 Docker socket 以支持 Docker 操作，挂载 npm 缓存以加速构建
            args '-v /var/run/docker.sock:/var/run/docker.sock -v /root/.npm:/root/.npm'
        }
    }

    // 定义环境变量
    environment {
        // CODING Docker 制品库地址
        DOCKER_REGISTRY = "${CCI_CURRENT_TEAM}-docker.pkg.${CCI_CURRENT_DOMAIN}"
        // Docker 镜像名称，包含项目名和服务名
        DOCKER_IMAGE_NAME_SERVER = "${PROJECT_NAME.toLowerCase()}/html2md/server"
        DOCKER_IMAGE_NAME_CLIENT = "${PROJECT_NAME.toLowerCase()}/html2md/client"
        // Docker 镜像版本，优先使用 Git Tag，没有则使用 Commit ID
        DOCKER_IMAGE_VERSION = "${GIT_TAG ?: GIT_COMMIT}"
        // 部署目标路径
        DEPLOY_PATH = "/www/wwwroot/html2md"
        // 远程服务器信息
        REMOTE_HOST = "47.101.210.21"
        REMOTE_USER = "ecs-user"
    }

    // 定义流水线阶段
    stages {
        // 阶段1：检出代码
        stage('检出代码') {
            steps {
                // 使用 Git SCM 插件检出代码
                checkout([$class: 'GitSCM',
                    branches: [[name: GIT_BUILD_REF]],
                    userRemoteConfigs: [[
                        url: GIT_REPO_URL,
                        credentialsId: CREDENTIALS_ID
                    ]]
                ])
            }
        }

        // 阶段2：安装项目依赖
        stage('安装依赖') {
            steps {
                // 使用 npm ci 而不是 npm install，以确保依赖版本一致
                sh '''
                echo "安装服务端依赖..."
                cd server
                npm ci
                
                echo "安装客户端依赖..."
                cd ../client
                npm ci
                '''
            }
        }

        // 阶段3：构建客户端
        stage('构建') {
            steps {
                // 使用 Vite 构建客户端代码
                sh '''
                echo "构建客户端..."
                cd client
                npm run build
                '''
            }
        }

        // 阶段4：构建和推送 Docker 镜像
        stage('构建镜像') {
            steps {
                script {
                    // 输出调试信息，方便排查问题
                    echo "Docker Registry: ${DOCKER_REGISTRY}"
                    echo "Server Image: ${DOCKER_REGISTRY}/${DOCKER_IMAGE_NAME_SERVER}:${DOCKER_IMAGE_VERSION}"
                    echo "Client Image: ${DOCKER_REGISTRY}/${DOCKER_IMAGE_NAME_CLIENT}:${DOCKER_IMAGE_VERSION}"

                    // 登录 Docker 制品库并推送镜像
                    docker.withRegistry(
                        "${CCI_CURRENT_WEB_PROTOCOL}://${DOCKER_REGISTRY}",
                        "${CODING_ARTIFACTS_CREDENTIALS_ID}"
                    ) {
                        // 构建并推送服务端镜像
                        def serverImage = docker.build(
                            "${DOCKER_REGISTRY}/${DOCKER_IMAGE_NAME_SERVER}:${DOCKER_IMAGE_VERSION}",
                            "-f server/Dockerfile server"
                        )
                        serverImage.push()
                        
                        // 构建并推送客户端镜像
                        def clientImage = docker.build(
                            "${DOCKER_REGISTRY}/${DOCKER_IMAGE_NAME_CLIENT}:${DOCKER_IMAGE_VERSION}",
                            "-f client/Dockerfile client"
                        )
                        clientImage.push()
                    }
                }
            }
        }

        // 阶段5：部署到生产服务器
        stage('部署到服务器') {
            steps {
                script {
                    // 使用凭证进行身份验证
                    withCredentials([
                        // 服务器登录凭证
                        usernamePassword(
                            credentialsId: '34eb2da4-a0da-4b55-9317-62d6e8aad98a',
                            usernameVariable: 'DEPLOY_USER',
                            passwordVariable: 'DEPLOY_PASSWORD'
                        ),
                        // Docker 制品库登录凭证
                        usernamePassword(
                            credentialsId: "${CODING_ARTIFACTS_CREDENTIALS_ID}",
                            usernameVariable: 'DOCKER_USER',
                            passwordVariable: 'DOCKER_PASSWORD'
                        )
                    ]) {
                        // 使用 expect 脚本处理交互式密码输入
                        sh '''
                            # 安装必要的工具
                            apt-get update && apt-get install -y expect sshpass

                            # 创建 expect 脚本用于自动化 SSH 登录和 Docker 登录
                            cat > deploy.exp << "EOF"
#!/usr/bin/expect -f
# 设置超时时间为 30 秒
set timeout 30

# 获取环境变量
set deploy_password [lindex $argv 0]
set deploy_user [lindex $argv 1]
set remote_host [lindex $argv 2]
set docker_user [lindex $argv 3]
set docker_password [lindex $argv 4]
set docker_registry [lindex $argv 5]
set deploy_path [lindex $argv 6]

# 启用调试模式
exp_internal 1
log_user 1

# 启动 SSH 连接，禁用主机密钥检查
spawn ssh -o StrictHostKeyChecking=no $deploy_user@$remote_host

# 处理密码提示和重试
set retry_count 0
set max_retries 3

while {$retry_count < $max_retries} {
    expect {
        timeout {
            puts "Error: Connection timed out"
            exit 1
        }
        eof {
            puts "Error: SSH connection failed"
            exit 1
        }
        "Permission denied" {
            puts "Password attempt $retry_count failed"
            incr retry_count
            if {$retry_count >= $max_retries} {
                puts "Error: Maximum password attempts exceeded"
                exit 1
            }
            exp_continue
        }
        "password:" {
            puts "Sending password (attempt $retry_count)"
            send -- "$deploy_password\r"
            exp_continue
        }
        -re "\\$ $" {
            puts "Successfully logged in"
            break
        }
    }
}

# 执行 Docker 登录
puts "Executing Docker login..."
send -- "sudo -S docker login -u $docker_user -p $docker_password $docker_registry\r"

# 处理 sudo 密码提示
expect {
    timeout {
        puts "Error: sudo password prompt timed out"
        exit 1
    }
    "password for $deploy_user:" {
        send -- "$deploy_password\r"
    }
    "Login Succeeded" {
        puts "Docker login successful (no sudo password required)"
    }
}

# 等待 Docker 登录结果
expect {
    timeout {
        puts "Error: Docker login timed out"
        exit 1
    }
    "Login Succeeded" {
        puts "Docker login successful"
        send -- "mkdir -p $deploy_path\r"
    }
    "Login failed" {
        puts "Error: Docker login failed"
        exit 1
    }
}

# 等待目录创建完成
expect {
    timeout {
        puts "Error: mkdir command timed out"
        exit 1
    }
    -re "\\$ $" {
        puts "Directory created successfully"
    }
}

# 退出 SSH 会话
send -- "exit\r"
expect eof
EOF

                            # 设置脚本权限并执行
                            chmod +x deploy.exp
                            ./deploy.exp "$DEPLOY_PASSWORD" "$DEPLOY_USER" "$REMOTE_HOST" "$DOCKER_USER" "$DOCKER_PASSWORD" "$DOCKER_REGISTRY" "$DEPLOY_PATH"

                            # 使用 sshpass 进行后续操作
                            echo "Copying configuration files..."
                            sshpass -p "$DEPLOY_PASSWORD" scp -o ConnectTimeout=30 docker-compose.yml $DEPLOY_USER@$REMOTE_HOST:$DEPLOY_PATH/
                            sshpass -p "$DEPLOY_PASSWORD" scp -o ConnectTimeout=30 nginx.conf $DEPLOY_USER@$REMOTE_HOST:$DEPLOY_PATH/

                            echo "Executing deployment commands..."
                            sshpass -p "$DEPLOY_PASSWORD" ssh -o ConnectTimeout=30 -o StrictHostKeyChecking=no $DEPLOY_USER@$REMOTE_HOST "cd $DEPLOY_PATH && \\
                                echo '$DEPLOY_PASSWORD' | sudo -S sed -i 's|image: .*server:.*|image: $DOCKER_REGISTRY/$DOCKER_IMAGE_NAME_SERVER:$DOCKER_IMAGE_VERSION|' docker-compose.yml && \\
                                echo '$DEPLOY_PASSWORD' | sudo -S sed -i 's|image: .*client:.*|image: $DOCKER_REGISTRY/$DOCKER_IMAGE_NAME_CLIENT:$DOCKER_IMAGE_VERSION|' docker-compose.yml && \\
                                echo '$DEPLOY_PASSWORD' | sudo -S docker-compose down && \\
                                echo '$DEPLOY_PASSWORD' | sudo -S docker-compose pull && \\
                                echo '$DEPLOY_PASSWORD' | sudo -S docker-compose up -d && \\
                                echo '$DEPLOY_PASSWORD' | sudo -S docker image prune -f"
                        '''
                    }
                }
            }
        }
    }

    // 定义流水线完成后的操作
    post {
        // 构建成功时的操作
        success {
            echo '部署成功，发送通知...'
        }
        // 构建失败时的操作
        failure {
            echo '部署失败，发送通知...'
        }
        // 无论成功失败都会执行的操作
        always {
            // 清理工作区，防止磁盘空间占用过大
            cleanWs()
        }
    }
} 