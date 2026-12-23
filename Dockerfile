# lain // present day — cartão estático servido por nginx
FROM nginx:alpine
COPY . /usr/share/nginx/html/
EXPOSE 80
