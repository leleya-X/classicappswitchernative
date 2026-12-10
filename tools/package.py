#!/usr/bin/env python3
"""Create a GNOME Shell extension zip from a staging directory."""

import os
import sys
import zipfile


def main() -> int:
    if len(sys.argv) != 3:
        print(f"usage: {sys.argv[0]} STAGE_DIR OUTPUT_ZIP", file=sys.stderr)
        return 2

    source, output = sys.argv[1], sys.argv[2]
    output = os.path.abspath(output)

    with zipfile.ZipFile(output, "w", zipfile.ZIP_DEFLATED) as archive:
        for root, dirs, files in os.walk(source):
            dirs[:] = sorted(d for d in dirs if d not in {".git", "build"})
            for name in sorted(files):
                path = os.path.join(root, name)
                arcname = os.path.relpath(path, source)
                archive.write(path, arcname)

    print(output)
    return 0


if __name__ == "__main__":
    sys.exit(main())
