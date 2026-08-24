#!/usr/bin/env bash
# Signs in to the development Grafana with its default admin credentials and writes the
# session as Playwright storage state for the Niteshift preview.
set -euo pipefail

port="${GRAFANA_PORT:-3000}"
user="${GRAFANA_ADMIN_USER:-admin}"
password="${GRAFANA_ADMIN_PASSWORD:-admin}"
base_url="http://localhost:$port"

state_file="${NITESHIFT_AUTH_STATE_FILE:?NITESHIFT_AUTH_STATE_FILE is not set}"

curl -sf --retry 60 --retry-connrefused --retry-delay 2 -o /dev/null "$base_url/api/health"

cookie_jar="$(mktemp)"
trap 'rm -f "$cookie_jar"' EXIT

curl -sf -o /dev/null -c "$cookie_jar" \
  -H 'Content-Type: application/json' \
  --data "$(jq -nc --arg user "$user" --arg password "$password" '{user: $user, password: $password}')" \
  "$base_url/login"

# Netscape cookie jar columns: domain, include subdomains, path, secure, expiry, name, value.
# Lines for HttpOnly cookies carry a "#HttpOnly_" prefix that is not a comment.
jq -Rn '{
  cookies: [
    inputs
    | select(length > 0)
    | startswith("#HttpOnly_") as $http_only
    | (if $http_only then .[10:] else . end)
    | select(startswith("#") | not)
    | split("\t")
    | select(length == 7)
    | {
        name: .[5],
        value: .[6],
        domain: .[0],
        path: .[2],
        expires: (.[4] | tonumber),
        httpOnly: $http_only,
        secure: (.[3] == "TRUE"),
        sameSite: "Lax",
      }
  ],
  origins: [],
}' "$cookie_jar" >"$state_file"

cookie_count="$(jq '.cookies | length' "$state_file")"
if [ "$cookie_count" -eq 0 ]; then
  echo "grafana login returned no cookies" >&2
  exit 1
fi
echo "wrote $cookie_count cookies for $base_url"
