"""Copy the public template into a new directory without overwriting a project."""
import argparse
from pathlib import Path
import shutil

def main():
    parser = argparse.ArgumentParser(description="生成阿杰圣诞树网页")
    parser.add_argument("directory", type=Path, help="新目录名称")
    args = parser.parse_args()
    root = Path(__file__).resolve().parents[1]
    dest = args.directory.resolve()
    if dest.exists():
        parser.error("目录已存在，请换一个新目录，原有内容不会被修改。")
    if (root / "assets") in dest.parents:
        parser.error("输出目录不能位于模板内。")
    shutil.copytree(root / "assets", dest)
    shutil.copy2(root / "LICENSE", dest / "LICENSE")
    print(dest / "index.html")

if __name__ == "__main__":
    main()

