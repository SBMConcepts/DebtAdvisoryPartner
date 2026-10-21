FROM node:24-alpine


WORKDIR /usr/src/app
# Set the working directory inside the container

COPY package.json package-lock.json ./

RUN npm ci

COPY . .

CMD ["sh", "-c", "npm run db:migrate && npm start"]