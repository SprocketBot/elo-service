ARG BASE_IMAGE=node:16-alpine
FROM $BASE_IMAGE AS app_image
WORKDIR /app
# This step looks stupid, but it copies from the source root to WORKDIR root
COPY ./ ./
RUN mkdir /app/secret
RUN touch /app/secret/dgraph-api-key.txt
RUN touch /app/secret/redis-password.txt
RUN npm i --location=global @nestjs/cli && npm i
RUN npm run build
RUN npm run test
ENTRYPOINT node --max-old-space-size=8192 /app/dist/main.js 
