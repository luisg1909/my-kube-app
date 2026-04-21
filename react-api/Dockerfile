
# Build React client
FROM node:18 AS build-client
WORKDIR /app/client
COPY client/package*.json ./
COPY client/ ./
RUN npm install && npm run build

# Build server runtime
FROM node:18
WORKDIR /app/server
# Install server deps
COPY server/package*.json ./
RUN npm install --only=production
# Copy server code
COPY server/ ./
# Copy built React app into server/public
COPY --from=build-client /app/client/dist ./public

ENV PORT=3000
EXPOSE 3000
CMD ["node", "index.js"]
