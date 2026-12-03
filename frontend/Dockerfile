# Frontend (static dashboard) — Phase 7. nginx:alpine serving the vanilla
# HTML/CSS/JS. The browser talks to the API directly on the host-published
# port (localhost:8080), so no reverse proxy is needed here.
FROM nginx:alpine

# Replace the default server block with ours.
RUN rm -f /etc/nginx/conf.d/default.conf
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Static assets.
COPY index.html test-harness.html /usr/share/nginx/html/
COPY css/ /usr/share/nginx/html/css/
COPY js/ /usr/share/nginx/html/js/
COPY components/ /usr/share/nginx/html/components/

EXPOSE 80
