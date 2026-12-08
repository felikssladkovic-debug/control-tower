#!/usr/bin/env python3
"""Conservative CI path mapping; unknown paths require every implemented job."""
import sys


def classify(paths):
    flags = {"backend": False, "frontend": False, "integration": False}
    for path in paths:
        if path.startswith("apps/backend/"):
            flags["backend"] = flags["integration"] = True
        elif path.startswith("apps/frontend/"):
            flags["frontend"] = flags["integration"] = True
        elif path.startswith(("docs/", "research/")) or path in (
            "README.md", "AGENTS.md", ".github/pull_request_template.md",
        ):
            continue
        else:
            flags = dict.fromkeys(flags, True)
    return flags


def main():
    # NUL-delimited input preserves filenames containing spaces or newlines.
    raw = sys.stdin.buffer.read()
    if raw and not raw.endswith(b"\0"):
        raise ValueError("incomplete path list")
    paths = [p.decode("utf-8", errors="surrogateescape") for p in raw.split(b"\0") if p]
    for key, value in classify(paths).items():
        print(f"{key}={str(value).lower()}")


if __name__ == "__main__":
    main()
