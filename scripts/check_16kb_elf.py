#!/usr/bin/env python3
"""Check 16 KiB ELF PT_LOAD alignment for native libraries in an APK/AAB."""
import struct
import sys
import zipfile

PAGE = 16_384


def load_segment_alignments(data: bytes):
    if len(data) < 64 or data[:4] != b"\x7fELF":
        return None
    elf_class = data[4]
    encoding = data[5]
    if elf_class not in (1, 2) or encoding not in (1, 2):
        return None
    endian = "<" if encoding == 1 else ">"
    if elf_class == 2:
        phoff = struct.unpack_from(endian + "Q", data, 32)[0]
        phentsize, phnum = struct.unpack_from(endian + "HH", data, 54)
        align_offset, align_format = 48, "Q"
    else:
        phoff = struct.unpack_from(endian + "I", data, 28)[0]
        phentsize, phnum = struct.unpack_from(endian + "HH", data, 42)
        align_offset, align_format = 28, "I"
    aligns = []
    for index in range(phnum):
        offset = phoff + index * phentsize
        if offset + phentsize > len(data):
            raise ValueError("truncated ELF program-header table")
        p_type = struct.unpack_from(endian + "I", data, offset)[0]
        if p_type == 1:  # PT_LOAD
            aligns.append(struct.unpack_from(endian + align_format, data, offset + align_offset)[0])
    return aligns


def main(path: str) -> int:
    failures = []
    with zipfile.ZipFile(path) as archive:
        libraries = [item for item in archive.infolist() if item.filename.endswith(".so")]
        if not libraries:
            print(f"{path}: no native .so libraries; 16 KiB ELF check not applicable")
            return 0
        for item in libraries:
            aligns = load_segment_alignments(archive.read(item.filename))
            if aligns is None:
                failures.append(f"{item.filename}: invalid ELF header")
                continue
            bad = [value for value in aligns if value < PAGE]
            if bad:
                failures.append(f"{item.filename}: PT_LOAD p_align {bad} < {PAGE}")
            print(f"{item.filename}: PT_LOAD alignments={aligns}")
    if failures:
        print("FAIL:", *failures, sep="\n")
        return 1
    print(f"{path}: all native ELF load segments are 16 KiB aligned")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1]))
