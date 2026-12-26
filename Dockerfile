FROM nginx:alpine
RUN mkdir -p /data/sync /data/tmp && chown -R nginx:nginx /data
VOLUME /data
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY public /usr/share/nginx/html
