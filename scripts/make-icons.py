import os
import struct
import subprocess
import sys
import tempfile
import zlib

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
SOURCE = os.path.join(ROOT, 'extension', 'icons', 'source.png')
ICONS = os.path.join(ROOT, 'extension', 'icons')
DOCS = os.path.join(ROOT, 'docs')
SIZES = (16, 32, 48, 128)
RADIUS = 0.22


def read_png(path):
    data = open(path, 'rb').read()
    if data[:8] != b'\x89PNG\r\n\x1a\n':
        raise ValueError('not a png: %s' % path)

    pos = 8
    header = None
    body = b''
    while pos < len(data):
        length = struct.unpack('>I', data[pos:pos + 4])[0]
        tag = data[pos + 4:pos + 8]
        chunk = data[pos + 8:pos + 8 + length]
        if tag == b'IHDR':
            header = struct.unpack('>IIBBBBB', chunk)
        elif tag == b'IDAT':
            body += chunk
        pos += 12 + length

    width, height, depth, colour, _, _, interlace = header
    if depth != 8 or interlace != 0 or colour not in (2, 6):
        raise ValueError('unsupported png format (depth %s, colour %s)' % (depth, colour))

    channels = 3 if colour == 2 else 4
    stride = width * channels
    raw = zlib.decompress(body)
    rows = []
    previous = bytearray(stride)

    for index in range(height):
        start = index * (stride + 1)
        filter_type = raw[start]
        line = bytearray(raw[start + 1:start + 1 + stride])
        for i in range(stride):
            left = line[i - channels] if i >= channels else 0
            up = previous[i]
            corner = previous[i - channels] if i >= channels else 0
            if filter_type == 1:
                line[i] = (line[i] + left) & 0xFF
            elif filter_type == 2:
                line[i] = (line[i] + up) & 0xFF
            elif filter_type == 3:
                line[i] = (line[i] + (left + up) // 2) & 0xFF
            elif filter_type == 4:
                p = left + up - corner
                pa, pb, pc = abs(p - left), abs(p - up), abs(p - corner)
                best = left if (pa <= pb and pa <= pc) else (up if pb <= pc else corner)
                line[i] = (line[i] + best) & 0xFF
        rows.append(line)
        previous = line

    return width, height, channels, rows


def write_png(path, width, height, rows):
    raw = b''.join(b'\x00' + bytes(row) for row in rows)

    def chunk(tag, payload):
        body = tag + payload
        return struct.pack('>I', len(payload)) + body + struct.pack('>I', zlib.crc32(body))

    png = b'\x89PNG\r\n\x1a\n'
    png += chunk(b'IHDR', struct.pack('>IIBBBBB', width, height, 8, 6, 0, 0, 0))
    png += chunk(b'IDAT', zlib.compress(raw, 9))
    png += chunk(b'IEND', b'')
    open(path, 'wb').write(png)


def inside(x, y, size, radius):
    edge = size - 1
    for cx, cy in ((radius, radius), (edge - radius, radius),
                   (radius, edge - radius), (edge - radius, edge - radius)):
        near_x = x < radius if cx == radius else x > edge - radius
        near_y = y < radius if cy == radius else y > edge - radius
        if near_x and near_y:
            return (x - cx) ** 2 + (y - cy) ** 2 <= radius ** 2
    return True


def resize(size, destination):
    subprocess.run(
        ['sips', '-z', str(size), str(size), SOURCE, '--out', destination],
        check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
    )


def render(size, destination):
    with tempfile.TemporaryDirectory() as workspace:
        scaled = os.path.join(workspace, 'scaled.png')
        resize(size, scaled)
        width, height, channels, rows = read_png(scaled)

    radius = RADIUS * size
    out = []
    for y in range(height):
        line = bytearray()
        row = rows[y]
        for x in range(width):
            at = x * channels
            r, g, b = row[at], row[at + 1], row[at + 2]
            a = row[at + 3] if channels == 4 else 255
            if not inside(x, y, size, radius):
                a = 0
            line.extend((r, g, b, a))
        out.append(line)

    write_png(destination, width, height, out)


if __name__ == '__main__':
    if not os.path.exists(SOURCE):
        sys.exit('missing %s — place the 1024px artwork there' % SOURCE)

    for size in SIZES:
        render(size, os.path.join(ICONS, 'icon%d.png' % size))
    render(256, os.path.join(DOCS, 'icon.png'))
    print('icons written from source.png')
