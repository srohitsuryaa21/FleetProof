FROM nginxinc/nginx-unprivileged:1.28-alpine
ARG COMMIT_SHA=local
ARG RUN_ID=local
LABEL org.opencontainers.image.revision=$COMMIT_SHA
ENV COMMIT_SHA=$COMMIT_SHA PIPELINE_RUN_ID=$RUN_ID
COPY site/ /usr/share/nginx/html/
COPY server.conf /etc/nginx/conf.d/default.conf
USER 101
EXPOSE 8080
