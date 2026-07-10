from pathlib import Path

from PIL import Image, ImageDraw, ImageFont


ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "assets"
FONT_PATH = Path(r"C:\Windows\Fonts\msyh.ttc")


def font(size: int) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(str(FONT_PATH), size=size)


def rounded(draw: ImageDraw.ImageDraw, box, radius, fill, outline=None, width=1):
    draw.rounded_rectangle(box, radius=radius, fill=fill, outline=outline, width=width)


def text(draw, xy, value, size, fill, weight=False):
    draw.text(xy, value, font=font(size), fill=fill)


def make_cover():
    img = Image.new("RGB", (1200, 675), "#F7F9FC")
    d = ImageDraw.Draw(img)
    rounded(d, (42, 42, 1158, 633), 24, "#FFFFFF", "#DDE3EF", 2)
    text(d, (86, 72), "重复订单高亮", 38, "#172033")
    text(d, (86, 125), "自动识别重复订单，一键定位、高亮并导出明细", 20, "#667085")

    rounded(d, (82, 196, 672, 538), 14, "#F9FAFB", "#D7DEE8", 2)
    rounded(d, (82, 196, 672, 248), 14, "#EEF4FF", "#EEF4FF", 1)
    d.line((82, 248, 672, 248), fill="#D7DEE8", width=2)
    text(d, (112, 212), "订单数据表", 19, "#1D4ED8")

    for y in [306, 364, 422, 480]:
        d.line((82, y, 672, y), fill="#E5EAF2", width=2)
    for x in [236, 390, 544]:
        d.line((x, 196, x, 538), fill="#E5EAF2", width=2)

    headers = [("订单号", 112), ("用户订单", 266), ("品牌", 420), ("状态", 574)]
    for label, x in headers:
        text(d, (x, 266), label, 16, "#364152")

    for y, order, user in [
        (324, "25353892", "692768...52626"),
        (382, "25353892", "695424...51244"),
    ]:
        rounded(d, (100, y, 654, y + 40), 8, "#FFF7E0")
        text(d, (112, y + 11), order, 16, "#111827")
        text(d, (266, y + 11), user, 16, "#111827")
        text(d, (420, y + 11), "小王迪巧", 16, "#111827")
        rounded(d, (568, y + 7, 626, y + 33), 13, "#FED7AA")
        text(d, (580, y + 10), "高亮", 14, "#9A3412")

    rounded(d, (712, 196, 1098, 538), 14, "#FFF1F0", "#FCA5A5", 2)
    text(d, (742, 216), "重复订单预览", 23, "#991B1B")
    for y, order in [(266, "25353892"), (365, "1104606219")]:
        rounded(d, (742, y, 1068, y + 76), 12, "#FFFFFF", "#FCA5A5", 2)
        text(d, (764, y + 20), order, 23, "#991B1B")
        rounded(d, (966, y + 10, 1000, y + 44), 8, "#FFFFFF", "#FCA5A5", 1)
        text(d, (974, y + 16), "眼", 16, "#DC2626")
        rounded(d, (1008, y + 10, 1042, y + 44), 8, "#FFFFFF", "#93C5FD", 1)
        text(d, (1016, y + 16), "色", 16, "#2563EB")

    rounded(d, (744, 468, 890, 508), 8, "#1456F0")
    text(d, (776, 478), "导出明细", 17, "#FFFFFF")
    rounded(d, (902, 468, 1068, 508), 8, "#FFFFFF", "#CBD5E1", 1)
    text(d, (934, 478), "实时检测", 17, "#334155")

    d.line((640, 370, 712, 315), fill="#1456F0", width=6)
    d.polygon([(704, 313), (724, 306), (716, 328)], fill="#1456F0")

    chips = [
        (86, "自动检测重复订单", "#E0F2FE", "#075985"),
        (322, "一键整组高亮", "#FEF3C7", "#92400E"),
        (526, "快速定位字段", "#DCFCE7", "#166534"),
        (720, "导出重复明细", "#FCE7F3", "#9D174D"),
    ]
    for x, label, bg, fg in chips:
        rounded(d, (x, 570, x + 190, 608), 19, bg)
        text(d, (x + 24, 578), label, 16, fg)

    img.save(ASSETS / "plugin-cover.png", "PNG")


def make_icon():
    img = Image.new("RGB", (512, 512), "#1456F0")
    d = ImageDraw.Draw(img)
    rounded(d, (96, 104, 416, 408), 34, "#FFFFFF")
    rounded(d, (126, 148, 386, 190), 12, "#DBEAFE")
    rounded(d, (126, 218, 386, 260), 12, "#FEE2E2")
    rounded(d, (126, 288, 386, 330), 12, "#FEE2E2")
    d.line((166, 240, 346, 240), fill="#EF4444", width=18)
    d.line((166, 310, 346, 310), fill="#EF4444", width=18)
    d.ellipse((284, 284, 432, 432), fill="#FACC15", outline="#FFFFFF", width=18)
    d.line((324, 358, 348, 382), fill="#92400E", width=18)
    d.line((348, 382, 396, 334), fill="#92400E", width=18)
    img.save(ASSETS / "plugin-icon.png", "PNG")


if __name__ == "__main__":
    ASSETS.mkdir(exist_ok=True)
    make_cover()
    make_icon()
