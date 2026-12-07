/**
 * 담당자: 김다윤
 * 날짜: 2026-12-07
 * 기능: GitHub의 main 변경을 감지해 프론트를 빌드한 후 S3·CloudFront에 자동 배포합니다.
 */
pipeline {
    agent any
    // Job SCM의 Branch Specifier는 */main, GitHub Webhook은 /github-webhook/으로 설정합니다.
    triggers { githubPush() }
    options {
        skipDefaultCheckout(true)
        disableConcurrentBuilds()
        timeout(time: 30, unit: 'MINUTES')
    }
    parameters {
        booleanParam(name: 'DEPLOY_FRONTEND', defaultValue: true, description: '기본값은 빌드 성공 후 프론트 자동 배포입니다. 수동으로 빌드만 검증할 때 해제하세요.')
    }
    environment {
        AWS_PROFILE = 'wooriduri'
        AWS_DEFAULT_REGION = 'ap-northeast-2'
        AWS_PAGER = ''
        VITE_API_BASE_URL = 'https://api.wooriduri.site'
    }
    stages {
        stage('코드 가져오기') {
            steps { checkout scm }
        }
        stage('프론트 빌드') {
            steps {
                sh '''
                    set -eu
                    node --version
                    npm --version
                    npm ci
                    unset FIGMA_PUBLIC_URL
                    npm run build
                    test -s dist/index.html
                    test -d dist/assets
                    git rev-parse HEAD > dist/version.txt
                '''
            }
        }
        stage('프론트 배포') {
            when { expression { params.DEPLOY_FRONTEND } }
            steps {
                script {
                    def revision = sh(script: 'git rev-parse HEAD', returnStdout: true).trim()
                    def mainRevision
                    withCredentials([gitUsernamePassword(
                        credentialsId: scm.userRemoteConfigs[0].credentialsId,
                        gitToolName: 'Default'
                    )]) {
                        mainRevision = sh(script: 'git ls-remote origin refs/heads/main', returnStdout: true).trim().tokenize()[0]
                    }
                    if (revision != mainRevision) {
                        error('최신 main 커밋이 아니므로 운영 배포를 중단합니다.')
                    }
                }
                sh '''
                    set -eu
                    aws sts get-caller-identity --query Arn --output text >/dev/null
                    aws s3api head-bucket --bucket wooriduri-frontend-861341509638
                    aws cloudfront get-distribution --id E25D8OG7BF13CA --query Distribution.Id --output text >/dev/null
                    # Upload hashed assets first; keep older assets for already-open pages.
                    aws s3 sync dist/assets/ s3://wooriduri-frontend-861341509638/assets/ --cache-control 'public,max-age=31536000,immutable' --only-show-errors
                    aws s3 sync dist/ s3://wooriduri-frontend-861341509638/ --exclude 'assets/*' --exclude 'index.html' --exclude '.git*' --cache-control 'no-cache' --only-show-errors
                    aws s3 cp dist/index.html s3://wooriduri-frontend-861341509638/index.html --content-type 'text/html' --cache-control 'no-cache' --only-show-errors
                    invalidation_id=$(aws cloudfront create-invalidation --distribution-id E25D8OG7BF13CA --paths '/*' --query Invalidation.Id --output text)
                    echo "CloudFront invalidation: $invalidation_id"
                    aws cloudfront wait invalidation-completed --distribution-id E25D8OG7BF13CA --id "$invalidation_id"
                    echo 'Frontend deployment succeeded: https://wooriduri.site'
                '''
            }
        }
    }
}
