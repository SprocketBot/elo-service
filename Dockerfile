ARG BASE_IMAGE=node:16-alpine
FROM $BASE_IMAGE AS test_image
ENTRYPOINT npm run test

FROM $BASE_IMAGE AS app_image
RUN npm i -g @nestjs/cli && npm i
RUN npm run build
ENTRYPOINT node /app/core/dist/main.js
