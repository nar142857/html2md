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
                    // 使用 CODING 凭证进行身份验证
                    withCredentials([
                        // Docker 制品库登录凭证
                        usernamePassword(
                            credentialsId: "${CODING_ARTIFACTS_CREDENTIALS_ID}",
                            usernameVariable: 'DOCKER_USER',
                            passwordVariable: 'DOCKER_PASSWORD'
                        )
                    ]) {
                        // 创建部署目录
                        sshCommand remote: [
                            name: 'deploy-server',
                            host: "${REMOTE_HOST}",
                            user: "${REMOTE_USER}",
                            identityFile: '~/.ssh/coding_deploy_key',
                            allowAnyHosts: true
                        ], command: "sudo mkdir -p ${DEPLOY_PATH} && sudo chown ${REMOTE_USER}:${REMOTE_USER} ${DEPLOY_PATH}"

                        // 复制配置文件
                        sshPut remote: [
                            name: 'deploy-server',
                            host: "${REMOTE_HOST}",
                            user: "${REMOTE_USER}",
                            identityFile: '~/.ssh/coding_deploy_key',
                            allowAnyHosts: true
                        ], from: 'docker-compose.yml', into: "${DEPLOY_PATH}"

                        sshPut remote: [
                            name: 'deploy-server',
                            host: "${REMOTE_HOST}",
                            user: "${REMOTE_USER}",
                            identityFile: '~/.ssh/coding_deploy_key',
                            allowAnyHosts: true
                        ], from: 'nginx.conf', into: "${DEPLOY_PATH}"

                        // 登录 Docker 制品库
                        sshCommand remote: [
                            name: 'deploy-server',
                            host: "${REMOTE_HOST}",
                            user: "${REMOTE_USER}",
                            identityFile: '~/.ssh/coding_deploy_key',
                            allowAnyHosts: true
                        ], command: "docker login -u ${DOCKER_USER} -p ${DOCKER_PASSWORD} ${DOCKER_REGISTRY}"

                        // 更新配置和部署服务
                        sshCommand remote: [
                            name: 'deploy-server',
                            host: "${REMOTE_HOST}",
                            user: "${REMOTE_USER}",
                            identityFile: '~/.ssh/coding_deploy_key',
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