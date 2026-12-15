"""Compare the same visible chapter across WebView scroll positions."""
import sys
from PIL import Image, ImageChops, ImageStat


def compare(selected, restored):
    a, b = [Image.open(p).convert('RGB') for p in (selected, restored)]
    assert a.size == b.size
    width, height = a.size
    # Focus on the middle paragraphs. After a tap WebView scrolls the
    # heading into view, while a restored chapter may retain the search bar.
    top, bottom = round(height * .43), round(height * .73)
    limit = round(height * .19)
    first = a.crop((5, top, width - 5, bottom))
    assert first.convert('L').entropy() > 1, 'No visible chapter text'

    def error(offset):
        other = b.crop((5, top + offset, width - 5, bottom + offset))
        return max(ImageStat.Stat(ImageChops.difference(first, other)).mean)

    distance, shift = min((error(i), i) for i in range(-limit, limit + 1))
    print('Chapter vertical offset', shift, 'mean difference', round(distance, 3))
    assert distance < 4, 'Chapter body changed'


if __name__ == '__main__':
    compare(*sys.argv[1:])
