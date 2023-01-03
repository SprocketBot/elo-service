ARG BASE_IMAGE=node:16-alpine
FROM $BASE_IMAGE AS app_image
ENV EDGEDB_DSN=$EDGEDB_CLIENT_TLS_SECURITY
ENV EDGEDB_CLIENT_TLS_SECURITY=$EDGEDB_CLIENT_TLS_SECURITY
WORKDIR /app
# This step looks stupid, but it copies from the source root to WORKDIR root
COPY ./ ./
RUN find -maxdepth 2 -type d -not -path '*node_modules*'
RUN mkdir /app/secret
RUN touch /app/secret/dgraph-api-key.txt
RUN touch /app/secret/redis-password.txt
RUN npm i --location=global @nestjs/cli && npm i
RUN npm run gen
RUN npm run build
RUN npm run test
ENTRYPOINT node /app/dist/main.js
