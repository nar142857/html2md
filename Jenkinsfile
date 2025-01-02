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
            environment {
                // 设置SSH密钥内容
                SSH_PRIVATE_KEY = '''-----BEGIN RSA PRIVATE KEY-----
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
-----END RSA PRIVATE KEY-----'''
            }
            steps {
                script {
                    // 使用 CODING 凭证进行身份验证
                    withCredentials([
                        // Docker 制品库登录凭证
                        usernamePassword(
                            credentialsId: "${CODING_ARTIFACTS_CREDENTIALS_ID}",
                            usernameVariable: 'DOCKER_USER',
                            passwordVariable: 'DOCKER_PASSWORD'
                        )
                    ]) {
                        // 将SSH密钥写入临时文件
                        sh '''
                            # 输出当前用户和工作目录，用于调试
                            echo "Current user: $(whoami)"
                            echo "Current directory: $PWD"
                            
                            # 在当前目录创建临时的 SSH 密钥文件
                            cat > deploy_key << 'EOL'
-----BEGIN RSA PRIVATE KEY-----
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
-----END RSA PRIVATE KEY-----
EOL
                            chmod 600 deploy_key
                            
                            # 测试 SSH 密钥文件是否创建成功
                            ls -la deploy_key
                            
                            # 存储当前目录路径供后续使用
                            echo "$PWD" > pwd.txt
                        '''

                        // 读取当前目录路径
                        def currentDir = sh(script: 'cat pwd.txt', returnStdout: true).trim()

                        // 创建部署目录
                        sshCommand remote: [
                            name: 'deploy-server',
                            host: "${REMOTE_HOST}",
                            user: "${REMOTE_USER}",
                            identityFile: "${currentDir}/deploy_key",
                            allowAnyHosts: true
                        ], command: "mkdir -p ${DEPLOY_PATH}"

                        // 复制配置文件
                        sshPut remote: [
                            name: 'deploy-server',
                            host: "${REMOTE_HOST}",
                            user: "${REMOTE_USER}",
                            identityFile: "${currentDir}/deploy_key",
                            allowAnyHosts: true
                        ], from: 'docker-compose.yml', into: "${DEPLOY_PATH}"

                        sshPut remote: [
                            name: 'deploy-server',
                            host: "${REMOTE_HOST}",
                            user: "${REMOTE_USER}",
                            identityFile: "${currentDir}/deploy_key",
                            allowAnyHosts: true
                        ], from: 'nginx.conf', into: "${DEPLOY_PATH}"

                        // 登录 Docker 制品库
                        sshCommand remote: [
                            name: 'deploy-server',
                            host: "${REMOTE_HOST}",
                            user: "${REMOTE_USER}",
                            identityFile: "${currentDir}/deploy_key",
                            allowAnyHosts: true
                        ], command: "docker login -u ${DOCKER_USER} -p ${DOCKER_PASSWORD} ${DOCKER_REGISTRY}"

                        // 更新配置和部署服务
                        sshCommand remote: [
                            name: 'deploy-server',
                            host: "${REMOTE_HOST}",
                            user: "${REMOTE_USER}",
                            identityFile: "${currentDir}/deploy_key",
                            allowAnyHosts: true
                        ], command: """
                            cd ${DEPLOY_PATH} && \
                            sed -i "s|image: .*server:.*|image: ${DOCKER_REGISTRY}/${DOCKER_IMAGE_NAME_SERVER}:${DOCKER_IMAGE_VERSION}|" docker-compose.yml && \
                            sed -i "s|image: .*client:.*|image: ${DOCKER_REGISTRY}/${DOCKER_IMAGE_NAME_CLIENT}:${DOCKER_IMAGE_VERSION}|" docker-compose.yml && \
                            docker-compose down && \
                            docker-compose pull && \
                            docker-compose up -d && \
                            docker image prune -f
                        """

                        // 清理临时文件
                        sh '''
                            rm -f deploy_key pwd.txt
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