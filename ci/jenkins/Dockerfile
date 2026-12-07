# 담당자: 김다윤
# 날짜: 2026-12-06
# 기능: Java·Node.js 22·AWS CLI를 포함해 프론트와 백엔드 배포 환경을 제공합니다.
FROM node:22-bookworm-slim AS node
FROM jenkins/jenkins:lts-jdk21

USER root
COPY --from=node /usr/local/bin/node /usr/local/bin/node
COPY --from=node /usr/local/lib/node_modules /usr/local/lib/node_modules
RUN ln -s /usr/local/lib/node_modules/npm/bin/npm-cli.js /usr/local/bin/npm \
    && ln -s /usr/local/lib/node_modules/npm/bin/npx-cli.js /usr/local/bin/npx \
    && apt-get update \
    && apt-get install -y --no-install-recommends curl unzip \
    && case "$(dpkg --print-architecture)" in \
         arm64) aws_arch=aarch64 ;; \
         amd64) aws_arch=x86_64 ;; \
         *) exit 1 ;; \
       esac \
    && curl -fsSL "https://awscli.amazonaws.com/awscli-exe-linux-${aws_arch}.zip" -o /tmp/awscliv2.zip \
    && unzip -q /tmp/awscliv2.zip -d /tmp \
    && /tmp/aws/install \
    && rm -rf /tmp/aws /tmp/awscliv2.zip /var/lib/apt/lists/*

USER jenkins
