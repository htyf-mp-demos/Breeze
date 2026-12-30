"""校验 README、分享码或打包后的下载码，依赖 Pillow 和 zxing-cpp。"""
from io import BytesIO
import json
from pathlib import Path
import sys
from urllib.parse import unquote
from zipfile import ZipFile

from PIL import Image
import zxingcpp

root = Path(__file__).resolve().parents[1]
app = json.loads((root / "app.json").read_text(encoding="utf-8"))["htyf"]


def decode(image):
    with Image.open(image) as data:
        result = zxingcpp.read_barcode(data)
    if result is None:
        raise ValueError("二维码无法解码")
    return result.text


def verify_share(path, check_readme=False):
    text = decode(path)
    prefix = "https://mp.dagouzhi.com/share?data="
    expected = {key: app[key] for key in (
        "type", "entry", "version", "name", "appid", "rotate", "appUrlConfig",
        "zipUrl", "projectname",
    )}
    expected["engines"] = "2.0.0"
    if not text.startswith(prefix) or json.loads(unquote(text[len(prefix):])) != expected:
        raise ValueError("分享二维码与公开配置不一致")
    if check_readme:
        readme = (root / "README.md").read_text(encoding="utf-8")
        if text not in readme or "(docs/assets/htyf-share-qr.png)" not in readme:
            raise ValueError("README 分享图或链接不一致")


def verify_package(path):
    with ZipFile(path) as package:
        corrupt = package.testzip()
        if corrupt is not None:
            raise ValueError(f"{path} CRC 错误 {corrupt}")
        config = json.loads(package.read("app.json"))
        for key in ("appid", "version", "zipUrl"):
            if config[key] != app[key]:
                raise ValueError(f"{path} 与本地配置不一致 {key}")
        # The CLI embeds the download URL and writes a share URL alongside the package.
        if decode(BytesIO(package.read("qrcode.png"))) != config["zipUrl"]:
            raise ValueError(f"{path} 下载码与包内 zipUrl 不一致")


if __name__ == "__main__":
    if not sys.argv[1:]:
        verify_share(root / "docs/assets/htyf-share-qr.png", check_readme=True)
    for argument in sys.argv[1:]:
        path = Path(argument)
        if path.suffix.lower() == ".dgz":
            verify_package(path)
        else:
            verify_share(path)
    print(app["appid"], app["version"], "OK")
