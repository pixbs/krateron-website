#!/usr/bin/env bash
# Cuts the planets out of the game into public/assets/planet.wasm. Needs Rust.
# hero.rs goes into the game's crate, for only there it reaches the planets. lib.rs is the border to JavaScript.
set -euo pipefail
game=3dbf1e374450538088f2cb24b74b81df17ee0f19 # of pixbs/krateron-strategy
here="$(cd "$(dirname "$0")" && pwd)"
work="${1:-$(mktemp -d)}"

cd "$work"
git init -q
git fetch -q --depth 1 https://github.com/pixbs/krateron-strategy "$game"
git checkout -q -f FETCH_HEAD
cp "$here/hero.rs" crates/game/src/
mkdir -p crates/hero/src
cp "$here/Cargo.toml" crates/hero/
cp "$here/lib.rs" crates/hero/src/
perl -pi -e 's/^mod guide;/mod guide;\npub mod hero;/' crates/game/src/lib.rs
perl -pi -e 's/^fn end\(level/pub(crate) fn end(level/' crates/game/src/map.rs
cargo build --quiet --release --package hero --target wasm32-unknown-unknown --target-dir target
cp target/wasm32-unknown-unknown/release/hero.wasm "$here/../public/assets/planet.wasm"
