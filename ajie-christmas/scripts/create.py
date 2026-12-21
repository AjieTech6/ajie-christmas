"""Build the verified local editor or a same-origin Cloudflare Pages project."""
from argparse import ArgumentParser
from pathlib import Path
from base64 import b64encode, b64decode
from hashlib import sha256
from urllib.request import urlopen
import json
import re
import shutil
import subprocess

SITE = 'https://ajietech6-noel.pages.dev'
TRACKS = ['31a5fca1ea993a3eb6b1112d068e1da329c3251f3676451e19236db3e40d748f', 'd9c09b3cf4f84ff52210bf4367126e8b0f79ae72af5b00086d7117835a83bcd8', '52ab1db2aae2cb54c8691e0c597e009bf80efd654573aefb44ee7ec5d0d90453', '9b0a56f8c51a7e5cbcb50e6b68605ffc52ece29bc8b7fe1e7906d3b6cbdca191']

def library(src):
    local = [src.parent/'private-music'/f'0{i}.mp3' for i in range(1,5)]
    if all(f.is_file() for f in local):
        data = [f.read_bytes() for f in local]
    else:
        # Read only the original four audio streams. Never run downloaded JS.
        if shutil.which('curl'):
            text = subprocess.check_output(['curl','-q','-fsS','--max-time','60','--max-filesize','9437184',SITE+'/']).decode('utf8')
        else:
            with urlopen(SITE+'/', timeout=45) as response:
                text = response.read(9*1024*1024).decode('utf8')
        tag = re.search(r'id="library"[^>]*>(.*?)</script>', text)
        if not tag:
            raise ValueError('未找到在线曲库，请检查网络或使用本机曲库。')
        data = [b64decode(item.split(',',1)[1],validate=True) for item in json.loads(tag[1])]
    if [sha256(track).hexdigest() for track in data] != TRACKS:
        raise ValueError('曲库与已验收版本不一致，请先核对四首原曲。')
    return json.dumps(['data:audio/mpeg;base64,'+b64encode(v).decode('ascii') for v in data])

def build(out, pages=False):
    if out.exists():
        raise FileExistsError('请指定一个新目录，避免覆盖已有作品。')
    api, public = ('','') if pages else (SITE,SITE+'/')
    src = Path(__file__).resolve().parents[1] / 'assets'
    def read(name):
        return (src / name).read_text(encoding='utf-8')
    html = read('index.html')
    if 'id="library">[]</script>' not in html or 'data-site=' in html:
        raise ValueError('只允许从无私用曲库的公共模板打包')
    attrs = ''
    if api:
        attrs += ' data-api="' + api + '"'
    if public:
        attrs += ' data-page="' + public + '"'
    html = html.replace('id="library"', 'id="library"' + attrs)
    worker = json.dumps(read('detect.js'),ensure_ascii=False)
    hands = read('hands.js').replace("new URL('./detect.js',import.meta.url)",
        "URL.createObjectURL(new Blob([" + worker + "],{type:'text/javascript'}))")
    share = read('share.js')
    tree = read('tree.js')
    for dep in ("import {enable} from './hands.js'", "import {setupShare,decodePhoto} from './share.js'"):
        if dep not in tree:
            raise ValueError('入口依赖发生变化，请更新打包脚本')
        tree = tree.replace(dep,'')
    def module(code, name):
        return "const "+name+"=(()=>{\n"+code.replace('export function ','function ').replace('export async function ','async function ')+"\nreturn "+name+"\n})();\n"
    js = "(()=>{\n'use strict'\n"+module(hands,'enable')+module(share,'{setupShare,decodePhoto}')+tree+"\n})();"
    if 'import.meta' in js or re.search(r'^(?:import |export )',js,re.M):
        raise ValueError('存在未处理的模块导入')
    tag = '<script type="module" src="./tree.js"></script>'
    if tag not in html:
        raise ValueError('页面入口不匹配')
    html = html.replace(tag, '<script>'+js.replace('</script','<\\/script')+'</script>')
    license_text=(src.parent/'LICENSE').read_text(encoding='utf8')
    html=html.replace('</html>','<!--\n'+license_text.replace('--','—')+'\n--></html>')
    # Embed a pristine, media-free shell for repeatable browser exports.
    clean = html.replace('id="library"'+attrs, 'id="library"')
    tag = '<script id="blueprint" type="text/plain">'
    if tag not in clean:
        raise ValueError('缺少成品模板入口')
    html = html.replace(tag, tag+b64encode(clean.encode('utf8')).decode('ascii'))
    # Keep the dictionary out of the base64 blueprint. No remote queries for wishes.
    directory = src / 'strokes'
    paths = {}
    for part in sorted(directory.glob('*.json')):
        paths.update(json.loads(part.read_text('utf8')))
    if len(paths) < 9000:
        raise ValueError('Incomplete stroke dictionary')
    notice = (directory/'ARPHICPL.TXT').read_text('utf8')
    paths['_license'] = notice
    dictionary = json.dumps(paths,ensure_ascii=False,separators=(',',':')).replace('<',r'\u003c')
    html = html.replace(tag, '<script id="wishStrokes" type="application/json">'+dictionary+'</script>'+tag)
    html = html.replace('id="library"'+attrs+'>[]</script>', 'id="library"'+attrs+'>'+library(src)+'</script>')
    out.mkdir(parents=True,exist_ok=False)
    (out/'index.html').write_bytes((html.rstrip()+'\n').encode('utf8'))
    if pages:
        meta='<title>你收到了一份专属圣诞礼物</title><meta name="description" content="有人为你准备了一棵会发光的圣诞树，轻触信封，听听这份祝福。"><meta property="og:title" content="你收到了一份专属圣诞礼物"><meta property="og:description" content="有人为你准备了一棵会发光的圣诞树，轻触信封，听听这份祝福。"><meta property="og:type" content="website"><meta property="og:image" content="https://ajietech6-noel.pages.dev/noel.jpg"><meta name="twitter:card" content="summary_large_image">'
        gift=re.sub('<title>.*?</title>',meta,html,count=1)
        (out/'gift.html').write_bytes((gift.rstrip()+'\n').encode('utf8'))
        for name in ('_worker.js','_headers','_routes.json','noel.jpg'):
            shutil.copyfile(src.parent/'server'/name,out/name)
    print(out/'index.html')

if __name__=='__main__':
    parser=ArgumentParser(description='阿杰圣诞树四曲制作页')
    parser.add_argument('out',type=Path)
    parser.add_argument('--pages',action='store_true',help='为自有 Cloudflare Pages 和 KV 构建同域版本')
    args=parser.parse_args()
    build(args.out,args.pages)

