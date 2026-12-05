FROM node:22-slim

WORKDIR /app

# Cai thu vien truoc de Docker tan dung cache khi chi sua code
COPY package.json package-lock.json ./
RUN npm ci --omit=dev

COPY src ./src
COPY scripts ./scripts

ENV NODE_ENV=production
EXPOSE 3000

# Khong chay bang quyen root
USER node

CMD ["node", "src/server.js"]