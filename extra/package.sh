#!/bin/bash

set -xeu -o pipefail

MOD_NAME="hero_appearance"
DAT3_VERSION="v0.11.1"
DAT3_URL="https://github.com/BGforgeNet/dat3/releases/download/${DAT3_VERSION}/dat3"
EXTRA_DIR="$(realpath extra)"
DAT3="$EXTRA_DIR/bin/dat3"
# zlib level for every .dat: 6 packs in under half the time of 9, for archives about 1% larger.
DAT3_LEVEL=6
release_dir="$(realpath release)"
appearance_dir="$(realpath appearance)"
trans_dir="$(realpath data/text)"

# Download dat3 tool if it doesn't exist
if [[ ! -f "$DAT3" ]]; then
    mkdir -p "$EXTRA_DIR/bin"
    # Through a temporary name, so an interrupted download is never taken for a complete one.
    wget -q "$DAT3_URL" -O "$DAT3.part"
    chmod +x "$DAT3.part"
    mv "$DAT3.part" "$DAT3"
fi

# package filename
short_sha="$(git rev-parse --short HEAD)"
version="git$short_sha"
if [[ -n "${GITHUB_REF-}" ]]; then
    if echo "$GITHUB_REF" | grep "refs/tags"; then # tagged
        version="$(echo "$GITHUB_REF" | sed 's|refs\/tags\/||')"
    fi
fi
zip="${MOD_NAME}_${version}.zip"

stage_dir="$release_dir/stage"
rm -rf "$stage_dir"
mkdir -p "$release_dir/appearance" "$release_dir/mods"

# Each set splits in two: its critter art, under critters.lst names, joins one art .dat; the rest (texts, skilldex
# art, the `_` standing frames sfall's selection screen previews) stays in the set's own appearance/<set>.dat.
for a_path in "$appearance_dir"/*/; do
    a="$(basename "$a_path")"
    art_stage="$stage_dir/art"
    set_stage="$stage_dir/sets/$a"
    mkdir -p "$set_stage" "$art_stage/art/critters"
    cp -r "$a_path"/. "$set_stage"/
    if [[ -d "$set_stage/art/critters" ]]; then
        find "$set_stage/art/critters" -type f ! -name '_*' -exec mv {} "$art_stage/art/critters"/ \;
    fi
    for lang_path in "$trans_dir"/*/; do
        lang="$(basename "$lang_path")"
        [[ "$lang" == "po" ]] && continue
        mkdir -p "$set_stage/text/$lang/game"
        cp "$trans_dir/$lang/$a"/* "$set_stage/text/$lang/game"/
    done
    "$DAT3" a -c "$DAT3_LEVEL" -C "$set_stage" "$release_dir/appearance/$a.dat" '*'
done
"$DAT3" a -c "$DAT3_LEVEL" -C "$stage_dir/art" "$release_dir/mods/$MOD_NAME.dat" '*'
rm -rf "$stage_dir"

cd "$release_dir"
# .dat files are already compressed: storing them is far faster, deflate gains nothing.
zip -0 -r "$zip" appearance mods
mv "$zip" ..
