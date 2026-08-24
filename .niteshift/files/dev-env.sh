#!/usr/bin/env bash
# Toolchain PATH shared by .niteshift/setup and the services in .niteshift/services.yaml.
# Source it, don't run it: services start from a minimal environment that has neither the
# Node.js version pinned in .nvmrc nor the Go toolchain on PATH.

_dev_env_repo="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"

NODE_VERSION="$(tr -d 'v[:space:]' <"$_dev_env_repo/.nvmrc")"
NODE_HOME="/opt/node-v$NODE_VERSION-linux-x64"
export NODE_VERSION NODE_HOME

if [ -d "$NODE_HOME/bin" ]; then
  PATH="$NODE_HOME/bin:$PATH"
fi
if [ -d /usr/local/go/bin ]; then
  PATH="/usr/local/go/bin:$PATH"
fi
export PATH

unset _dev_env_repo
