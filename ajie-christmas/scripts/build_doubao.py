"""Build a media-free, single-file Doubao Work publication copy."""
from argparse import ArgumentParser
from html import escape
from pathlib import Path
from urllib.parse import urlsplit
from zipfile import ZipFile, ZIP_DEFLATED
from base64 import b64encode
import json
import re

def https(value, root=False):
    u = urlsplit(value)
    if (u.scheme != 'https' or not u.hostname or u.netloc != u.hostname
            or u.fragment or u.query or (root and u.path not in ('','/'))
            or re.search(r'[\s\\<>"]', value)):
        raise ValueError('使用已确认的 HTTPS 地址，不能包含账号、查询参数或片段')
    return value.rstrip('/') if root else value

def build(out, api='', public=''):
    src = Path(__file__).resolve().parents[1] / 'assets'
    def read(name):
        return (src / name).read_text(encoding='utf-8')
    html = read('index.html')
    if 'id="library">[]</script>' not in html or 'data-site=' in html:
        raise ValueError('只允许从无私用曲库的公共模板打包')
    attrs = ''
    if api:
        attrs += ' data-api="' + escape(https(api, True)) + '"'
    if public:
        attrs += ' data-page="' + escape(https(public)) + '"'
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
    payload=(html.rstrip()+'\n').encode('utf8')
    if len(payload)>48*1024*1024:
        raise ValueError('超过发布副本的 48 MiB 预算')
    out.mkdir(parents=True,exist_ok=False)
    (out/'index.html').write_bytes(payload)
    (out/'portable.txt').write_bytes((clean.rstrip()+'\n').encode('utf8'))
    with ZipFile(out/'share.zip','x',compression=ZIP_DEFLATED) as z:
        z.writestr('index.html',payload)
    print(f'{out}  index.html + share.zip  ({len(payload)} bytes)')

if __name__=='__main__':
    p=ArgumentParser(description='生成豆包工作发布副本，不上传文件')
    p.add_argument('out',type=Path)
    p.add_argument('--api-origin',default='',help='跨域分享服务的 HTTPS 根地址，默认同源')
    p.add_argument('--public-url',default='',help='平台返回的稳定网页地址，默认沿用当前路径')
    opts=p.parse_args()
    build(opts.out,opts.api_origin,opts.public_url)
