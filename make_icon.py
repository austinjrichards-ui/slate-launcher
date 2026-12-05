from PIL import Image, ImageDraw
def icon(size, path):
    s = size * 4
    im = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.ellipse([0, 0, s - 1, s - 1], fill=(20, 20, 23, 255))
    # minimal clock-like mark: thin ring + two hands
    w = int(s * 0.035)
    r = s * 0.30
    c = s / 2
    d.ellipse([c - r, c - r, c + r, c + r], outline=(237, 237, 238, 255), width=w)
    d.line([c, c, c, c - r * 0.62], fill=(237, 237, 238, 255), width=w)
    d.line([c, c, c + r * 0.45, c + r * 0.18], fill=(157, 184, 255, 255), width=w)
    d.ellipse([c - w, c - w, c + w, c + w], fill=(237, 237, 238, 255))
    im.resize((size, size), Image.LANCZOS).save(path)
icon(192, "res/mipmap-xxxhdpi/ic_launcher.png")
icon(96, "res/mipmap-xhdpi/ic_launcher.png")
icon(72, "res/mipmap-hdpi/ic_launcher.png")
icon(512, "icon-512.png")
