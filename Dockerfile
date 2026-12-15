FROM node:24-alpine

WORKDIR /app

RUN apk add --no-cache wget

ENV NEXT_TELEMETRY_DISABLED=1

COPY package*.json ./
RUN npm ci --ignore-scripts

COPY . .

EXPOSE 3000

CMD ["npm", "run", "dev"]