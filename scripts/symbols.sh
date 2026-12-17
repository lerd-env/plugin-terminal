#!/bin/sh
# Builds ui/vendor/symbols.css from the pinned Nerd Fonts release. Needs curl
# and pyftsubset (fonttools with brotli).
set -e
cd "$(dirname "$0")/.."
version=v3.5.1
sha=01172f37db8543edb102e5cb5c64101c9f4686630804d49b419aa07b23a69996
# Only the private-use icons and the power symbols: the font's few ordinary
# characters, such as the lightning emoji, stay with the system's fonts.
powerline=U+E0A0-E0D7
icons=U+23FB-23FE,U+2B58,U+E000-E09F,U+E0D8-F8FF,U+F0000-FFFFD

tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
curl -fsSL -o "$tmp/font.tar.xz" "https://github.com/ryanoasis/nerd-fonts/releases/download/$version/NerdFontsSymbolsOnly.tar.xz"
echo "$sha  $tmp/font.tar.xz" | sha256sum -c - >/dev/null
tar xf "$tmp/font.tar.xz" -C "$tmp"

# Inline, since lerd serves plugin pages sandboxed and a browser refuses a font
# file to a page with no origin of its own.
face() { # characters, size
	pyftsubset "$tmp/SymbolsNerdFontMono-Regular.ttf" --unicodes="$1" --drop-tables+=PfEd --no-hinting --flavor=woff2 --output-file="$tmp/face.woff2"
	printf '@font-face { font-family: "Lerd Symbols"; unicode-range: %s; size-adjust: %s; src: url(data:font/woff2;base64,' "$1" "$2"
	base64 <"$tmp/face.woff2" | tr -d '\n'
	echo ') format("woff2"); }'
}
# The icons are nearly two cells wide at full size and would touch the text
# after their space. Powerline's separators must stay as tall as the line.
{
	echo "/* Symbols Nerd Font Mono $version, built by scripts/symbols.sh. Licenses in LICENSE-symbols. */"
	face "$powerline" 100%
	face "$icons" 75%
} >ui/vendor/symbols.css
{
	cat "$tmp/LICENSE"
	printf '\nThe icon sets in the font, with their own licenses:\n\n'
	sed -n '/^| Icon set name/,/^$/p' "$tmp/README.md"
} >ui/vendor/LICENSE-symbols
