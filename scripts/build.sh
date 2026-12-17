#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p bin
build=$(mktemp -d ./bin/build.XXXXXXXX)
trap 'rm -rf "$build"' EXIT
for arch in arm64 x86_64; do
  xcrun swiftc -swift-version 5 -O -whole-module-optimization -target "$arch-apple-macosx14.0" native/*.swift -o "$build/$arch"
done
xcrun lipo -create "$build/arm64" "$build/x86_64" -output "$build/OpenSkydive"
/usr/bin/codesign --force --sign - --identifier io.github.aninstein.openskydive "$build/OpenSkydive"
mv "$build/OpenSkydive" bin/OpenSkydive
