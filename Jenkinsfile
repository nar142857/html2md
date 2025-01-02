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
                SSH_PRIVATE_KEY = '''-----BEGIN OPENSSH PRIVATE KEY-----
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
-----END OPENSSH PRIVATE KEY-----'''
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
                            echo "$SSH_PRIVATE_KEY" > deploy_key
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