ARG BASE_IMAGE=node:16-alpine
FROM $BASE_IMAGE AS app_image
WORKDIR /usr/app
# This step looks stupid, but it copies from the source root to WORKDIR root
COPY ./ ./
RUN npm i --location=global @nestjs/cli && npm i
RUN npm run build
RUN npm run test
ENTRYPOINT node /app/core/dist/main.js
