#!/bin/sh
# bin/info against a stand-in lerd whose php answers as each runtime would.
cd "$(dirname "$0")/.." || exit 1
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
failed=0

check() { # name, what lerd php prints, its exit code, the container expected
	printf '#!/bin/sh\nprintf %%s "%s"\nexit %s\n' "$2" "$3" >"$tmp/lerd"
	chmod +x "$tmp/lerd"
	got=$(LERD_BIN="$tmp/lerd" sh bin/info)
	case $got in
	'{"container":"'"$4"'","host":"'*) echo "ok   $1" ;;
	*) echo "FAIL $1: $got"; failed=1 ;;
	esac
}

check "a container is named by its user and PHP" "Linux root@php8.4" 0 "root@php8.4"
check "PHP on the Mac itself means no container" "Darwin someone@php8.4" 0 ""
check "a PHP that does not answer keeps the container" "" 1 "root@php"
exit $failed
