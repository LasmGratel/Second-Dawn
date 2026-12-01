"""Minimal NBT writer for Minecraft structure templates (no dependencies).

Values map to tags like this:
  bool -> Byte, int -> Int, float -> Float, str -> String, dict -> Compound,
  list -> List (element type taken from the first element; empty lists are List<End>),
  Byte(x)/Short(x)/Long(x)/Double(x) wrappers force other numeric types, IntArray([...]) forces an int array.
"""
import gzip
import struct


class Byte(int): pass
class Short(int): pass
class Long(int): pass
class Double(float): pass
class IntArray(list): pass


TAG_END, TAG_BYTE, TAG_SHORT, TAG_INT, TAG_LONG, TAG_FLOAT, TAG_DOUBLE = 0, 1, 2, 3, 4, 5, 6
TAG_BYTE_ARRAY, TAG_STRING, TAG_LIST, TAG_COMPOUND, TAG_INT_ARRAY = 7, 8, 9, 10, 11


def _tag_type(v):
    if isinstance(v, bool) or isinstance(v, Byte): return TAG_BYTE
    if isinstance(v, Short): return TAG_SHORT
    if isinstance(v, Long): return TAG_LONG
    if isinstance(v, int): return TAG_INT
    if isinstance(v, Double): return TAG_DOUBLE
    if isinstance(v, float): return TAG_FLOAT
    if isinstance(v, str): return TAG_STRING
    if isinstance(v, IntArray): return TAG_INT_ARRAY
    if isinstance(v, list): return TAG_LIST
    if isinstance(v, dict): return TAG_COMPOUND
    raise TypeError(f"no NBT type for {type(v)}")


def _str(s):
    b = s.encode("utf-8")
    return struct.pack(">H", len(b)) + b


def _payload(v):
    t = _tag_type(v)
    if t == TAG_BYTE: return struct.pack(">b", int(v))
    if t == TAG_SHORT: return struct.pack(">h", v)
    if t == TAG_INT: return struct.pack(">i", v)
    if t == TAG_LONG: return struct.pack(">q", v)
    if t == TAG_FLOAT: return struct.pack(">f", v)
    if t == TAG_DOUBLE: return struct.pack(">d", v)
    if t == TAG_STRING: return _str(v)
    if t == TAG_INT_ARRAY: return struct.pack(">i", len(v)) + b"".join(struct.pack(">i", x) for x in v)
    if t == TAG_LIST:
        if not v: return struct.pack(">bi", TAG_END, 0)
        et = _tag_type(v[0])
        return struct.pack(">bi", et, len(v)) + b"".join(_payload(x) for x in v)
    if t == TAG_COMPOUND:
        out = b""
        for k, x in v.items():
            out += struct.pack(">b", _tag_type(x)) + _str(k) + _payload(x)
        return out + struct.pack(">b", TAG_END)
    raise TypeError(t)


def write(path, root: dict):
    data = struct.pack(">b", TAG_COMPOUND) + _str("") + _payload(root)
    with gzip.open(path, "wb") as f:
        f.write(data)


class Structure:
    """Collects blocks by position, then writes a structure template (.nbt)."""

    DATA_VERSION = 3955  # Minecraft 1.21.1

    def __init__(self, sx, sy, sz):
        self.size = (sx, sy, sz)
        self.blocks = {}  # (x, y, z) -> (name, props tuple, nbt or None)

    def set(self, x, y, z, name, props=None, nbt=None):
        if not (0 <= x < self.size[0] and 0 <= y < self.size[1] and 0 <= z < self.size[2]):
            return
        self.blocks[(x, y, z)] = (name, tuple(sorted((props or {}).items())), nbt)

    def get(self, x, y, z):
        b = self.blocks.get((x, y, z))
        return b[0] if b else None

    def fill(self, x0, y0, z0, x1, y1, z1, name, props=None):
        for x in range(min(x0, x1), max(x0, x1) + 1):
            for y in range(min(y0, y1), max(y0, y1) + 1):
                for z in range(min(z0, z1), max(z0, z1) + 1):
                    self.set(x, y, z, name, props)

    def write(self, path):
        palette, index, blocks = [], {}, []
        for pos in sorted(self.blocks, key=lambda p: (p[1], p[2], p[0])):
            name, props, nbt = self.blocks[pos]
            key = (name, props)
            if key not in index:
                index[key] = len(palette)
                entry = {"Name": name}
                if props:
                    entry["Properties"] = {k: str(v) for k, v in props}
                palette.append(entry)
            b = {"pos": [pos[0], pos[1], pos[2]], "state": index[key]}
            if nbt is not None:
                b["nbt"] = nbt
            blocks.append(b)
        write(path, {
            "DataVersion": self.DATA_VERSION,
            "size": list(self.size),
            "palette": palette,
            "blocks": blocks,
            "entities": [],
        })
        return len(blocks), len(palette)
