FROM node:18 

WORKDIR /usr/src/app

COPY package*.json ./
RUN npm install --production

COPY . .

# 포트번호
EXPOSE 8083

CMD ["npm", "start"]
