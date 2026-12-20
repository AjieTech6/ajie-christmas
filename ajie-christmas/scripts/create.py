"""Copy the public template into a new directory without overwriting a project."""
import argparse
import json
from pathlib import Path
import shutil

def main():
    parser = argparse.ArgumentParser(description="生成阿杰圣诞树网页")
    parser.add_argument("directory", type=Path, help="新目录名称")
    parser.add_argument("--local-music", action="store_true", help="仅在私用预览中带上本机的四首录音")
    args = parser.parse_args()
    root = Path(__file__).resolve().parents[1]
    dest = args.directory.resolve()
    if dest.exists():
        parser.error("目录已存在，请换一个新目录，原有内容不会被修改。")
    if (root / "assets") in dest.parents:
        parser.error("输出目录不能位于模板内。")
    files = [root / "private-music" / f"{i:02}.mp3" for i in range(1, 5)]
    if args.local_music and not all(f.is_file() for f in files):
        parser.error("私用曲库不完整，请准备 private-music/01.mp3 至 04.mp3，或去掉 --local-music。")
    shutil.copytree(root / "assets", dest)
    if args.local_music:
        (dest / "music").mkdir()
        for f in files:
            shutil.copyfile(f, dest / "music" / f.name)
        entry = dest / "index.html"
        urls = json.dumps(["music/" + f.name for f in files])
        html = entry.read_text(encoding="utf-8")
        entry.write_text(html.replace('id="library">[]', 'id="library">' + urls), encoding="utf-8")
        print("私用预览含本机录音，请勿直接发布此目录。")
    shutil.copy2(root / "LICENSE", dest / "LICENSE")
    print(dest / "index.html")

if __name__ == "__main__":
    main()

