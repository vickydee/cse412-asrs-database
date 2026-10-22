# Multi-stage Dockerfile for AeroSafety
# Stage 1: Build frontend
FROM node:22-slim AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

# Stage 2: Production runtime
FROM node:22-slim AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3000
COPY package*.json ./
RUN npm ci --omit=dev

COPY --from=builder /app/dist ./dist
COPY --from=builder /app/scripts ./scripts
COPY --from=builder /app/src/server ./src/server
COPY --from=builder /app/src/types.ts ./src/types.ts
COPY --from=builder /app/src/utils ./src/utils

EXPOSE 3000

CMD ["npm", "start"]
