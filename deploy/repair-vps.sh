#!/usr/bin/env bash
set -euo pipefail
domain=dsgtacticboard.cloud
site=/etc/nginx/sites-available/valorantboard
link=/etc/nginx/sites-enabled/valorantboard
root=/var/www/letsencrypt
cert=/etc/letsencrypt/live/$domain
nonce=$2
[[ $nonce =~ ^[0-9a-f]{32}$ && $EUID == 0 ]]
valid() {
  [[ -s $cert/fullchain.pem && -s $cert/privkey.pem ]] &&
  openssl x509 -in "$cert/fullchain.pem" -noout -checkend 0 >/dev/null &&
  openssl x509 -in "$cert/fullchain.pem" -noout -checkhost "$domain" | grep -q 'does match'
}
deps() {
  local missing=() item
  for item in "$@"; do
    if ! command -v "$item" >/dev/null; then missing+=("$item"); fi
  done
  if (( ${#missing[@]} )); then
    export DEBIAN_FRONTEND=noninteractive
    apt-get -o Acquire::Retries=1 -o Acquire::http::Timeout=15 update
    apt-get install --no-remove --no-install-recommends -y "${missing[@]}"
  fi
}
activate(){
  local backup=/var/backups/valorantboard-$nonce-$1
  if [[ -e $link || -L $link ]]; then
    [[ $(readlink -f "$link") == "$site" ]] || { echo "Unexpected site link: $link"; exit 1; }
  fi
  mkdir -p "$backup"
  if [[ -f $site ]]; then cp -p "$site" "$backup/site"; fi
  if [[ -L $link ]]; then touch "$backup/enabled"; fi
  rollback(){
    if [[ -e $backup/site ]]; then cp -p "$backup/site" "$site"; else rm -f "$site"; fi
    if [[ ! -e $backup/enabled ]]; then rm -f "$link"; fi
    nginx -t && systemctl reload nginx
  }
  install -m 644 "$1" "$site"
  if [[ ! -L $link ]]; then ln -s "$site" "$link"; fi
  if ! nginx -t || ! systemctl reload nginx; then rollback; exit 1; fi
  sleep 1
  if ! "$2"; then echo 'Local validation failed. Rolling back site.'; rollback; exit 1; fi
}
http_test(){
  [[ $(curl --noproxy '*' -fsS --max-time 5 -H "Host: $domain" "http://127.0.0.1/.well-known/acme-challenge/$nonce") == "$nonce" ]]
}
tls_test(){
  local args=(--noproxy '*' -fsS --max-time 8 --resolve "$domain:443:127.0.0.1")
  [[ $(curl "${args[@]}" "https://$domain/health") == 'ValorantBoard OK' ]] &&
  curl "${args[@]}" -H "Origin: https://$domain:27604" "https://$domain/socket.io/?EIO=4&transport=polling" | grep -q '^0{"sid":'
}
case "$1" in
  prepare)
    deps curl openssl nginx
    /usr/bin/node -e 'if(parseInt(process.versions.node)<24)process.exit(1)'
    systemctl start valorantboard
    curl --retry 3 --retry-connrefused -fsS --max-time 6 http://127.0.0.1:4175/health | grep -qx 'ValorantBoard OK'
    systemctl start nginx
    install -d -m 755 "$root/.well-known/acme-challenge"
    if ! valid; then
      printf '%s' "$nonce" > "$root/.well-known/acme-challenge/$nonce"
      chmod 644 "$root/.well-known/acme-challenge/$nonce"
      if ! http_test; then activate nginx-valorantboard-http.conf http_test; fi
    fi
    ;;
  status) if valid; then echo valid; else echo missing; fi ;;
  issue)
    deps certbot
    certbot certonly --webroot -w "$root" --cert-name "$domain" -d "$domain" --keep-until-expiring
    valid
    ;;
  activate)
    valid
    activate nginx-valorantboard.conf tls_test
    if command -v certbot >/dev/null; then
      install -d -m 755 /etc/letsencrypt/renewal-hooks/deploy
      printf '%s\n' '#!/bin/sh' 'nginx -t && systemctl reload nginx' >/etc/letsencrypt/renewal-hooks/deploy/valorantboard-nginx
      chmod 755 /etc/letsencrypt/renewal-hooks/deploy/valorantboard-nginx
      if systemctl cat certbot.timer >/dev/null 2>&1; then systemctl enable --now certbot.timer; fi
    fi
    echo 'Local HTTPS and room handshake OK'
    ;;
  *) exit 2 ;;
esac
