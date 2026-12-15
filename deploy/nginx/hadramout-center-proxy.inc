# Shared by every server block in hadramout-center.conf that serves the app. Installed by deploy/server-setup.sh to
# /opt/mailcow-dockerized/data/conf/nginx/hadramout-center/proxy.inc (a sub-folder: mailcow's nginx only loads *.conf from the
# top folder, so this file is read only where it is included).

# Real visitor IP, believed only from Cloudflare's published ranges (https://www.cloudflare.com/ips/).
set_real_ip_from 173.245.48.0/20;
set_real_ip_from 103.21.244.0/22;
set_real_ip_from 103.22.200.0/22;
set_real_ip_from 103.31.4.0/22;
set_real_ip_from 141.101.64.0/18;
set_real_ip_from 108.162.192.0/18;
set_real_ip_from 190.93.240.0/20;
set_real_ip_from 188.114.96.0/20;
set_real_ip_from 197.234.240.0/22;
set_real_ip_from 198.41.128.0/17;
set_real_ip_from 162.158.0.0/15;
set_real_ip_from 104.16.0.0/13;
set_real_ip_from 104.24.0.0/14;
set_real_ip_from 172.64.0.0/13;
set_real_ip_from 131.0.72.0/22;
set_real_ip_from 2400:cb00::/32;
set_real_ip_from 2606:4700::/32;
set_real_ip_from 2803:f800::/32;
set_real_ip_from 2405:b500::/32;
set_real_ip_from 2405:8100::/32;
set_real_ip_from 2a06:98c0::/29;
set_real_ip_from 2c0f:f248::/32;
real_ip_header CF-Connecting-IP;

# Security headers (CSP, HSTS, nosniff, frame-ancestors, ...) and cache headers are set by the Next.js app itself.
client_max_body_size 100m;   # admin uploads: an issue of the magazine is a PDF of up to 65 MB (Cloudflare passes 100 MB at most)

# Resolved per request through Docker's DNS, so mailcow's nginx still starts when the app container is down (the site then
# answers 502 instead).
resolver 127.0.0.11 valid=10s ipv6=off;
set $hadramout_center_app http://hadramout-center-app:3000;
set $hadramout_center_staging_app http://hadramout-center-staging-app:3000;
set $hadramout_center_docs_app http://hadramout-center-docs-app:8080;

proxy_http_version 1.1;
proxy_set_header Connection        "";
proxy_set_header Host              $host;
proxy_set_header X-Real-IP         $remote_addr;
proxy_set_header X-Forwarded-For   $remote_addr;
proxy_set_header X-Forwarded-Proto https;
proxy_set_header X-Forwarded-Host  $host;
proxy_connect_timeout 5s;
proxy_read_timeout 60s;
