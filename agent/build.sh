#!/bin/bash
# ─── cPPM Agent Build Script ──────────────────────────────────────────────────
# Builds binaries for Windows (amd64), Linux (amd64), and Linux (arm64)
# Output goes to ./dist/

set -e

VERSION="1.0.0"
MODULE="github.com/cppm/agent"
CMD="./cmd/cppm-agent"
DIST="./dist"

echo "══════════════════════════════════════════"
echo "  cPPM Agent Build  v${VERSION}"
echo "══════════════════════════════════════════"

mkdir -p "$DIST"

build() {
  local OS=$1
  local ARCH=$2
  local EXT=$3
  local OUT="${DIST}/cppm-agent-${OS}-${ARCH}${EXT}"

  echo "  → Building ${OS}/${ARCH}..."
  GOOS=$OS GOARCH=$ARCH CGO_ENABLED=0 go build \
    -ldflags="-s -w -X main.AgentVersion=${VERSION}" \
    -o "$OUT" \
    "$CMD"

  echo "    ✅ ${OUT}  ($(du -sh "$OUT" | cut -f1))"
}

cd "$(dirname "$0")"

go mod tidy

build windows amd64 .exe
build linux   amd64 ""
build linux   arm64 ""

# Copy config template alongside each binary
cp cppm_agent.ini.template "${DIST}/cppm_agent.ini.template"

echo ""
echo "══════════════════════════════════════════"
echo "  Build complete. Output in: ${DIST}/"
echo ""
ls -lh "${DIST}/"
echo ""
echo "  Quick start:"
echo "  1. Copy the binary + cppm_agent.ini.template to your server"
echo "  2. Rename template → cppm_agent.ini and fill in credentials"
echo "  3. Test:   ./cppm-agent-linux-amd64 --test"
echo "  4. Run:    ./cppm-agent-linux-amd64 --daemon"
echo "  5. Install as service: sudo ./cppm-agent-linux-amd64 --install"
echo "══════════════════════════════════════════"
