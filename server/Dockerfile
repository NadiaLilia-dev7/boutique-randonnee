FROM node:24.23.0-trixie-slim AS build
WORKDIR /app

# Prisma needs OpenSSL to apply the migrations
RUN apt-get update && apt-get install -y --no-install-recommends openssl && rm -rf /var/lib/apt/lists/*

COPY package.json package-lock.json ./
RUN npm ci

COPY tsconfig.json tsconfig.build.json prisma.config.ts ./
COPY prisma ./prisma
# "prisma generate" requires DATABASE_URL but never connects to it
RUN DATABASE_URL=postgresql://unused npx prisma generate

COPY src ./src
RUN npm run build

USER node


FROM node:24.23.0-trixie-slim AS production
WORKDIR /app
ENV NODE_ENV=production

COPY package.json package-lock.json ./
# Without --omit=optional, npm also installs prisma and typescript, optional peers of @prisma/client
RUN npm ci --omit=dev --omit=optional && npm cache clean --force

COPY --from=build /app/dist ./dist

USER node
EXPOSE 3000
CMD ["node", "dist/index.js"]
