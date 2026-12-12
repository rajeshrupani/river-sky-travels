FROM node:24-alpine

WORKDIR /app
ENV NODE_ENV=production
ENV PORT=8787

COPY package.json ./
COPY server.js config.js ./
COPY lib ./lib
COPY views ./views
COPY public ./public

RUN mkdir -p data
VOLUME ["/app/data"]

EXPOSE 8787
CMD ["node", "server.js"]
