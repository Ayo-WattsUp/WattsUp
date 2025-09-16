// S13P21A201/Jenkinsfile (기술 스택별 최적화 버전)

pipeline {
    environment {
        DOCKERHUB_USERNAME = 'youngh0'
        GIT_HASH = sh(script: 'git rev-parse --short HEAD', returnStdout: true).trim()
    }

    agent any

    stages {
        stage('Prepare') {
            steps {
                script {
                    def changedFiles = sh(script: 'git diff --name-only HEAD~1 HEAD', returnStdout: true).trim()
                    echo "Changed files in this commit:\n${changedFiles}"
                    env.CHANGED_FILES = changedFiles
                }
            }
        }

        // --- 1. 빌드 스테이지 (기술 스택별 최적화) ---
        stage('Build Changed Services in Parallel') {
            parallel {
                // Spring Boot (Business-Server)
                stage('[Build] Business-Server') {
                    when { expression { env.CHANGED_FILES.contains('wattsup/backend/business-server/') } }
                    agent any
                    steps {
                        dir('wattsup/backend/business-server') {
                            script {
                                try {
                                    unstash 'gradle-cache-business' 
                                    echo "Gradle cache restored for Business-Server"
                                } catch (e) {
                                    echo "No Gradle cache found for Business-Server"
                                }
                            }
                            echo "Building Spring Boot Business-Server..."
                            sh 'chmod +x ./gradlew'
                            sh './gradlew clean build -x test'
                            stash name: 'gradle-cache-business', includes: '.gradle/**'
                        }
                    }
                }

                // Node.js (SmartThings-Server)
                stage('[Build] SmartThings-Server') {
                    when { expression { env.CHANGED_FILES.contains('wattsup/backend/smartthings-server/') } }
                    agent { docker { image 'node:20-alpine' } }
                    steps {
                        dir('wattsup/backend/smartthings-server') {
                            echo "Building Node.js SmartThings-Server..."
                            sh 'npm ci'
                            sh 'npm run build || echo "No build script found"'
                        }
                    }
                }

                // Python (Batch-Server) - 간단한 의존성 설치만
                stage('[Build] Batch-Server') {
                    when { expression { env.CHANGED_FILES.contains('wattsup/backend/batch-server/') } }
                    agent { docker { image 'python:3.11-slim' } }
                    steps {
                        dir('wattsup/backend/batch-server') {
                            echo "Preparing Python Batch-Server..."
                            sh 'pip install --no-cache-dir -r requirements.txt || echo "No requirements.txt found"'
                            sh 'python -m py_compile *.py || echo "No Python files to compile"'
                        }
                    }
                }

                // FastAPI (Recommend-Server)
                stage('[Build] Recommend-Server') {
                    when { expression { env.CHANGED_FILES.contains('wattsup/backend/recommend-server/') } }
                    agent { docker { image 'python:3.11-slim' } }
                    steps {
                        dir('wattsup/backend/recommend-server') {
                            echo "Building FastAPI Recommend-Server..."
                            sh 'pip install --no-cache-dir -r requirements.txt'
                            sh 'python -m py_compile *.py || echo "No Python files to compile"'
                        }
                    }
                }

                // React (Frontend)
                stage('[Build] Frontend') {
                    when { expression { env.CHANGED_FILES.contains('wattsup/frontend/') } }
                    agent { docker { image 'node:20-alpine' } }
                    steps {
                        dir('wattsup/frontend') {
                            echo "Building React Frontend..."
                            sh 'npm ci'
                            sh 'npm run build'
                        }
                    }
                }
            }
        }

        // --- 2. 패키징 스테이지 ---
        stage('Package Changed Services as Docker Images in Parallel') {
            parallel {
                stage('[Package] Business-Server') {
                    when { expression { env.CHANGED_FILES.contains('wattsup/backend/business-server/') } }
                    agent any
                    steps {
                        dir('wattsup/backend/business-server') {
                            echo "Packaging Spring Boot Business-Server Docker image..."
                            script {
                                def imageName = "${env.DOCKERHUB_USERNAME}/wattsup-business-server"
                                def customImage = docker.build(imageName)
                                docker.withRegistry('https://index.docker.io/v1/', 'dockerhub-credentials') {
                                    customImage.push("${env.GIT_HASH}")
                                    customImage.push("latest")
                                }
                            }
                        }
                    }
                }

                stage('[Package] SmartThings-Server') {
                    when { expression { env.CHANGED_FILES.contains('wattsup/backend/smartthings-server/') } }
                    agent any // 오타 수정: anydk -> any
                    steps {
                        dir('wattsup/backend/smartthings-server') {
                            echo "Packaging Node.js SmartThings-Server Docker image..."
                            script {
                                def imageName = "${env.DOCKERHUB_USERNAME}/wattsup-smartthings-server"
                                def customImage = docker.build(imageName)
                                docker.withRegistry('https://index.docker.io/v1/', 'dockerhub-credentials') {
                                    customImage.push("${env.GIT_HASH}")
                                    customImage.push("latest")
                                }
                            }
                        }
                    }
                }

                stage('[Package] Batch-Server') {
                    when { expression { env.CHANGED_FILES.contains('wattsup/backend/batch-server/') } }
                    agent any
                    steps {
                        dir('wattsup/backend/batch-server') {
                            echo "Packaging Python Batch-Server Docker image..."
                            script {
                                def imageName = "${env.DOCKERHUB_USERNAME}/wattsup-batch-server"
                                def customImage = docker.build(imageName)
                                docker.withRegistry('https://index.docker.io/v1/', 'dockerhub-credentials') {
                                    customImage.push("${env.GIT_HASH}")
                                    customImage.push("latest")
                                }
                            }
                        }
                    }
                }

                stage('[Package] Recommend-Server') {
                    when { expression { env.CHANGED_FILES.contains('wattsup/backend/recommend-server/') } }
                    agent any
                    steps {
                        dir('wattsup/backend/recommend-server') {
                            echo "Packaging FastAPI Recommend-Server Docker image..."
                            script {
                                def imageName = "${env.DOCKERHUB_USERNAME}/wattsup-recommend-server"
                                def customImage = docker.build(imageName)
                                docker.withRegistry('https://index.docker.io/v1/', 'dockerhub-credentials') {
                                    customImage.push("${env.GIT_HASH}")
                                    customImage.push("latest")
                                }
                            }
                        }
                    }
                }

                stage('[Package] Frontend') {
                    when { expression { env.CHANGED_FILES.contains('wattsup/frontend/') } }
                    agent any
                    steps {
                        dir('wattsup/frontend') {
                            echo "Packaging React Frontend Docker image..."
                            script {
                                def imageName = "${env.DOCKERHUB_USERNAME}/wattsup-frontend"
                                def customImage = docker.build(imageName)
                                docker.withRegistry('https://index.docker.io/v1/', 'dockerhub-credentials') {
                                    customImage.push("${env.GIT_HASH}")
                                    customImage.push("latest")
                                }
                            }
                        }
                    }
                }
            }
        }

        // --- 3. 배포 스테이지 ---
        stage('Deploy Changed Services in Parallel') {
            parallel {
                stage('[Deploy] Business-Server') {
                    when { expression { env.CHANGED_FILES.contains('wattsup/backend/business-server/') } }
                    steps {
                        echo "Deploying Spring Boot [business-server] via Blue/Green..."
                        sshagent(credentials: ['jenkins-ssh-key']) {
                            sh "ssh -o StrictHostKeyChecking=no ubuntu@i13a402.p.ssafy.io '~/app/deploy.sh business-server'"
                        }
                    }
                }

                stage('[Deploy] Frontend') {
                    when { expression { env.CHANGED_FILES.contains('wattsup/frontend/') } }
                    steps {
                        echo "Deploying React [frontend] via Blue/Green..."
                        sshagent(credentials: ['jenkins-ssh-key']) {
                            sh "ssh -o StrictHostKeyChecking=no ubuntu@i13a402.p.ssafy.io '~/app/deploy.sh frontend'"
                        }
                    }
                }

                stage('[Deploy] SmartThings-Server') {
                    when { expression { env.CHANGED_FILES.contains('wattsup/backend/smartthings-server/') } }
                    steps {
                        echo "Deploying Node.js [smartthings-server] via recreate..."
                        sshagent(credentials: ['jenkins-ssh-key']) {
                            sh "ssh -o StrictHostKeyChecking=no ubuntu@i13a402.p.ssafy.io 'cd ~/app && docker-compose pull smartthings-server && docker-compose up -d --force-recreate smartthings-server'"
                        }
                    }
                }

                stage('[Deploy] Batch-Server') {
                    when { expression { env.CHANGED_FILES.contains('wattsup/backend/batch-server/') } }
                    steps {
                        echo "Deploying Python [batch-server] via recreate..."
                        sshagent(credentials: ['jenkins-ssh-key']) {
                            sh "ssh -o StrictHostKeyChecking=no ubuntu@i13a402.p.ssafy.io 'cd ~/app && docker-compose pull batch-server && docker-compose up -d --force-recreate batch-server'"
                        }
                    }
                }

                stage('[Deploy] Recommend-Server') {
                    when { expression { env.CHANGED_FILES.contains('wattsup/backend/recommend-server/') } }
                    steps {
                        echo "Deploying FastAPI [recommend-server] via recreate..."
                        sshagent(credentials: ['jenkins-ssh-key']) {
                            sh "ssh -o StrictHostKeyChecking=no ubuntu@i13a402.p.ssafy.io 'cd ~/app && docker-compose pull recommend-server && docker-compose up -d --force-recreate recommend-server'"
                        }
                    }
                }
            }
        }

        // --- 4. 정리 스테이지 ---
        stage('Cleanup') {
            steps {
                echo "Cleaning up Jenkins workspace..."
                sh "docker image prune -f"
            }
        }
    }

    post {
        always {
            echo '파이프라인 실행이 완료되었습니다.'
            cleanWs()
        }
        success {
            echo "빌드 성공!"
            mattermostSend(
                color: 'good',
                message: "✅ **빌드 성공!**\n- **Job:** `${env.JOB_NAME}`\n- **Build:** `${env.BUILD_NUMBER}`\n- **URL:** `${env.BUILD_URL}`"
            )
        }
        failure {
            echo "빌드 실패!"
            mattermostSend(
                color: 'danger',
                message: "🚨 **빌드 실패!**\n- **Job:** `${env.JOB_NAME}`\n- **Build:** `${env.BUILD_NUMBER}`\n- **URL:** `${env.BUILD_URL}`"
            )
        }
    }
}