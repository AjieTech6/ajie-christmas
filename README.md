# 阿杰圣诞树

[打开四曲圣诞树](https://ajietech6-noel.pages.dev/) · [下载 Skill](https://github.com/AjieTech6/ajie-christmas/archive/refs/heads/main.zip) · [查看技能规则](ajie-christmas/SKILL.md)

在「装扮」中添加照片、选择音乐、填写祝福，点「完成」再点「分享」。一次生成同一份礼物的两种分享方式。

- **复制链接**。朋友打开后轻触火漆印章拆信，音乐随信封开启。若没有声音，点右上角音符。微信内转发可预览通用圣诞树封面和标题，具体显示取决于客户端。
- **保存圣诞贺卡**。保存带树景、最多三张照片、祝福和二维码的海报。微信里可长按保存，收件人长按识别二维码或扫码拆信。

链接和二维码都可打开这份礼物，有效期为 30 天。贺卡图片上的照片与文字不会随链接到期消失，请只发给信任的人。修改后重新分享，旧链接保留生成时的内容。

## 豆包工作提示词

```text
https://github.com/AjieTech6/ajie-christmas
请使用阿杰圣诞 Skill，直接打开现成的四曲手势圣诞树制作页，保留原画面和动画。换好照片和音乐后，点「分享」生成 30 天有效的链接。
```

## 玩法

点击树身散开、再点聚拢，拖动旋转，点照片放大，点礼盒拆礼物，点树顶星星直接播放星尘文字。开启手势后张掌散开、握拳聚拢、捏合抓照片。手势识别需要摄像头权限和联网加载 MediaPipe，不能使用摄像头时可直接点按。

四首曲目为《极光初雪》《冬夜来信》《星夜圣诞》《平安夜》。

## 分享与隐私

每份礼物最多 12 张照片，加上选中的一首音乐和设置，加密后合计不超过 12 MiB。祝福语、礼盒文字、灯色、雪量、雪花大小及照片显示开关一起保存。摄像头画面和只预览的文字不上传。

在制作页点「圣诞星」编辑文字，点「点亮星星」只预览，点「预保存」才把这句话放入下一份加密礼物。可再次编辑并预保存，修改后要重新分享。点树顶星星直接播放，再点重播。收件人点树顶或「圣诞星」都不会弹出输入框。没有预保存时显示「愿你平安喜乐」。

分享时浏览器先加密，服务器保存密文。链接中 #gift= 后的部分含解密信息，请完整复制，仅发给信任的人。持链接者可以查看和保存内容。每份礼物从生成起独立计时，满 30 天服务端拒绝读取，KV 按过期时间清理。到期无法收回对方已保存的副本。制作页本身长期使用。

## 安装与本机使用

解压后把含 SKILL.md 的 ajie-christmas 文件夹放入技能目录。Codex 用户可放在 ~/.codex/skills/ 下，在新会话中输入「用 $ajie-christmas 打开四曲圣诞树」。

需要独立制作页时，在仓库根目录运行以下命令，然后双击生成的 index.html。构建需要 Python 3.10 或更新版本及网络，生成时会从在线制作页加载并校验四首曲目。分享时需联网。

```sh
python ajie-christmas/scripts/create.py private-preview
```

自建服务请看 [Cloudflare Pages 和 KV 部署](ajie-christmas/references/publishing.md)。

## 来源和许可

视觉参考大卫·戴的 [星夜圣诞](https://github.com/wdaaaa/nocturne-de-noel)，本项目使用独立实现的 Canvas 场景。原创代码与说明按 [MIT](LICENSE) 发布。第三方录音、模型和 [MediaPipe](https://ai.google.dev/edge/mediapipe/solutions/vision/hand_landmarker) 不在此授权内。公开再发布前请确认素材使用权。仓库不包含原参考项目源码、录音或临时真人照片。

贺卡二维码在浏览器内生成，使用 Kazuhiko Arase 的 [QR Code Generator](https://github.com/kazuhikoarase/qrcode-generator)（MIT）。

星尘文字使用 [Hanzi Writer Data](https://github.com/chanind/hanzi-writer-data) 2.0.1 的笔画中线数据，来自 Make Me a Hanzi 和文鼎科技。量化后的数据按 [Arphic Public License](ajie-christmas/assets/strokes/ARPHICPL.TXT) 单独授权。
