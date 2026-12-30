#!/bin/sh
# The build command at Cloudflare. The repository is public, so the postal address is a variable there and gets in only here.
set -eu
[ -n "${ADDRESS:-}" ] || { echo "The build variable ADDRESS is missing"; exit 1; }
sed -i "s/{{ADDRESS}}/$ADDRESS/" public/imprint.html public/privacy.html
