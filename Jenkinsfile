pipeline {
    agent {
        docker {
            image 'node:18-alpine'
            args '-v /root/.npm:/root/.npm'  // 缓存 npm 包
        }
    }

    environment {
        DOCKER_REGISTRY = "${CCI_CURRENT_TEAM}-docker.pkg.${CCI_CURRENT_DOMAIN}"
        DOCKER_IMAGE_NAME_SERVER = "${PROJECT_NAME.toLowerCase()}/server"
        DOCKER_IMAGE_NAME_CLIENT = "${PROJECT_NAME.toLowerCase()}/client"
        DOCKER_IMAGE_VERSION = "${GIT_TAG ?: GIT_COMMIT}"
        DEPLOY_PATH = "/www/wwwroot/html2md"
    }

    stages {
        stage('检出代码') {
            steps {
                checkout([$class: 'GitSCM',
                    branches: [[name: GIT_BUILD_REF]],
                    userRemoteConfigs: [[
                        url: GIT_REPO_URL,
                        credentialsId: CREDENTIALS_ID
                    ]]
                ])
            }
        }

        stage('安装依赖') {
            steps {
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

        stage('代码检查') {
            parallel {
                stage('服务端检查') {
                    steps {
                        sh '''
                        cd server
                        echo "运行服务端代码检查..."
                        npm audit
                        '''
                    }
                }
                stage('客户端检查') {
                    steps {
                        sh '''
                        cd client
                        echo "运行客户端代码检查..."
                        npm audit
                        '''
                    }
                }
            }
        }

        stage('构建') {
            steps {
                sh '''
                echo "构建客户端..."
                cd client
                npm run build
                '''
            }
        }

        stage('构建镜像') {
            steps {
                script {
                    docker.withRegistry(
                        "${CCI_CURRENT_WEB_PROTOCOL}://${DOCKER_REGISTRY}",
                        "${CODING_ARTIFACTS_CREDENTIALS_ID}"
                    ) {
                        // 构建服务端镜像
                        def serverImage = docker.build(
                            "${DOCKER_REGISTRY}/${DOCKER_IMAGE_NAME_SERVER}:${DOCKER_IMAGE_VERSION}",
                            "-f server/Dockerfile server"
                        )
                        serverImage.push()
                        
                        // 构建客户端镜像
                        def clientImage = docker.build(
                            "${DOCKER_REGISTRY}/${DOCKER_IMAGE_NAME_CLIENT}:${DOCKER_IMAGE_VERSION}",
                            "-f client/Dockerfile client"
                        )
                        clientImage.push()
                    }
                }
            }
        }

        stage('部署到服务器') {
            steps {
                script {
                    def remoteConfig = [:]
                    remoteConfig.name = "production-server"
                    remoteConfig.host = "${REMOTE_HOST}"
                    remoteConfig.port = "${REMOTE_SSH_PORT}".toInteger()
                    remoteConfig.allowAnyHosts = true

                    withCredentials([
                        sshUserPrivateKey(
                            credentialsId: "${REMOTE_CRED}",
                            keyFileVariable: "privateKeyFilePath"
                        ),
                        usernamePassword(
                            credentialsId: "${CODING_ARTIFACTS_CREDENTIALS_ID}",
                            usernameVariable: 'CODING_DOCKER_REG_USERNAME',
                            passwordVariable: 'CODING_DOCKER_REG_PASSWORD'
                        )
                    ]) {
                        remoteConfig.user = "${REMOTE_USER_NAME}"
                        remoteConfig.identityFile = privateKeyFilePath

                        // 登录 Docker 仓库
                        sshCommand(
                            remote: remoteConfig,
                            command: "docker login -u ${CODING_DOCKER_REG_USERNAME} -p ${CODING_DOCKER_REG_PASSWORD} ${DOCKER_REGISTRY}",
                            sudo: true
                        )

                        // 创建部署目录
                        sshCommand(
                            remote: remoteConfig,
                            command: """
                                mkdir -p ${DEPLOY_PATH}
                                cd ${DEPLOY_PATH}
                            """,
                            sudo: true
                        )

                        // 复制配置文件
                        sshPut(
                            remote: remoteConfig,
                            from: 'docker-compose.yml',
                            into: "${DEPLOY_PATH}/docker-compose.yml"
                        )
                        sshPut(
                            remote: remoteConfig,
                            from: 'nginx.conf',
                            into: "${DEPLOY_PATH}/nginx.conf"
                        )

                        // 更新镜像版本
                        sshCommand(
                            remote: remoteConfig,
                            command: """
                                cd ${DEPLOY_PATH}
                                sed -i 's|image: .*server:.*|image: ${DOCKER_REGISTRY}/${DOCKER_IMAGE_NAME_SERVER}:${DOCKER_IMAGE_VERSION}|' docker-compose.yml
                                sed -i 's|image: .*client:.*|image: ${DOCKER_REGISTRY}/${DOCKER_IMAGE_NAME_CLIENT}:${DOCKER_IMAGE_VERSION}|' docker-compose.yml
                            """,
                            sudo: true
                        )

                        // 部署服务
                        sshCommand(
                            remote: remoteConfig,
                            command: """
                                cd ${DEPLOY_PATH}
                                docker-compose down
                                docker-compose pull
                                docker-compose up -d
                                docker image prune -f
                            """,
                            sudo: true
                        )
                    }
                }
            }
        }
    }

    post {
        success {
            echo '部署成功，发送通知...'
            // 添加成功通知逻辑
        }
        failure {
            echo '部署失败，发送通知...'
            // 添加失败通知逻辑
        }
        always {
            // 清理工作区
            cleanWs()
        }
    }
} 