FROM node:20-alpine

# Install OpenSSL 3 (needed by Prisma on Alpine 3.18+)
RUN apk add --no-cache openssl

WORKDIR /app

COPY package.json package-lock.json* ./
RUN npm install

COPY prisma ./prisma/
RUN npx prisma generate

COPY . .

RUN mkdir -p /app/uploads

EXPOSE 4000

CMD ["npm", "run", "dev"]
