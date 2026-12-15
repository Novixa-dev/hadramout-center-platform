# hadramout-center.novixa.dev before the launch: the site itself. Installed once by deploy/server-setup.sh as
# hadramout-center/novixa.inc and then left alone; deploy/scripts/go-live.sh replaces it with a 301 to hadramout.center.
location / {
    proxy_pass $hadramout_center_app;
}
