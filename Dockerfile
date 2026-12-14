FROM node:20-alpine AS base
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

# зависимости
COPY package*.json ./
RUN npm ci

# prisma client
COPY prisma ./prisma
RUN npx prisma generate

# исходники
COPY . .

EXPOSE 3000
CMD ["npm", "run", "dev"]