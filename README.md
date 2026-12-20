# 阿杰圣诞 Skill

把一句祝福做成能隔空旋转、拆礼物和许愿的圣诞树。无需先准备照片，也可以在页面里换成自己的照片。

[原有在线演示（部分网络受限）](https://ajie-christmas.widespruce128.chatgpt.site/) · [下载 Skill](https://github.com/AjieTech6/ajie-christmas/archive/refs/heads/main.zip) · [豆包工作提示词](ajie-christmas/doubao.txt)

## 极光之夜

制作页和收到的链接使用同一个场景。点击右上角「装扮」选择照片、音乐和雪景，点「保存成品 · 下载网页」。将下载的 HTML 交给豆包工作原样发布，再复制作品链接。接收方打开链接后点右上角音符播放。公开示例为程序绘制的卡片和自编伴奏，上传自己的照片或音频即可替换。

画面参考大卫·戴的 [星夜圣诞](https://github.com/wdaaaa/nocturne-de-noel)。本仓库使用独立编写的 Canvas 场景和交互实现，不包含参考项目源码、模型、第三方录音或临时人像。

## 豆包工作优先发布

[单文件发布副本](ajie-christmas/doubao/index.html) · [发布与手机微信验收](ajie-christmas/references/publishing.md) · [分享后端](ajie-christmas/server/README.md)

```text
https://github.com/AjieTech6/ajie-christmas
请用这个 Skill 的 doubao/index.html 给我制作一棵能换照片和音乐的手势圣诞树，先给我可下载的制作页。等我传回保存好的网页后，用豆包工作原样发布，给我能发给朋友的网页链接。
```

**换好照片后请使用最新下载的成品文件。** 公开后持链接的人可以查看和保存其中的素材，静态作品不会自动过期。修改后要重新保存和发布。最多 12 张照片，只带当前音乐，照片和音乐合计限 34 MiB。

开发者构建空白制作页时，在仓库根目录执行 `python ajie-christmas/scripts/build_doubao.py doubao-release` 得到 index.html 和 share.zip。静态发布只提供网页，上传和读取 30 天礼物还需配套的私有存储接口。发布入口和接口都需要在手机微信里测试。

## 用豆包工作生成

复制 [完整提示词](ajie-christmas/doubao.txt) 的内容，粘贴到豆包工作。若当前界面支持读取项目附件，可同时附上解压后的 SKILL.md 与 assets 里的文件，要求它在原模板上修改。生成结果与发布功能取决于当前使用环境。

## 用支持 SKILL.md 的助手

下载并解压，将带有 SKILL.md 的 ajie-christmas 目录放进工具的技能目录。Codex 可放在 ~/.codex/skills/ 下，然后新开会话输入

> 用 $ajie-christmas 做一棵经典绿色圣诞树，祝福语写“愿你的每个冬天都有温暖的回忆”，保留拍立得、手势、礼盒和分享。先给我本机预览。

## 自己运行网页

在仓库根目录使用 Python 3 执行

```sh
python ajie-christmas/scripts/create.py christmas-site
cd christmas-site
python -m http.server 8080 --bind 127.0.0.1
```

打开 http://127.0.0.1:8080/ 。需要发给朋友时，将生成目录部署到支持 HTTPS 的静态站点。可以直接使用上方在线体验入口。

## 玩法与隐私

- 张掌散开、握拳聚拢、移动旋转、捏合抓照片，单独竖起食指约一秒许愿。点击或触摸也能操作。
- 录屏时点收起隐藏预览，点停止手势释放摄像头。设备和浏览器需支持摄像头及 Worker。首次开启从 jsDelivr 和 Google 加载 MediaPipe 运行库与模型，网络受限时可用点击或拖动。
- 仅在已部署限时分享服务时，点击「生成 30 天分享链接」后，将当前最多 12 张照片、选中的一首音乐、祝福、礼盒文字、灯色、雪量、雪花大小和照片显示开关在浏览器加密后上传，合计限 12 MB。凭完整链接免登录还原，点击音乐播放。服务端从创建起 30 天后拒绝读取，过期文件在后续访问或上传时清理。心愿、摄像头画面及未选音乐不上传。
- 直接使用[在线圣诞树](https://ajie-christmas.widespruce128.chatgpt.site/)。自行部署请看[分享服务配置](ajie-christmas/server/README.md)。单独静态预览没有上传接口。
- 当前模板使用 Canvas 绘制空间投影、程序化示例卡片和 Web Audio 合成音乐。

## 背景音乐

点击「音乐」试听自编的《平安夜》八音盒版。在「装扮 → 背景音乐」里，选择 01 极光初雪 · Mzz、02 冬夜来信 · 贺卡版、03 星夜圣诞 · Ikson 或 04 平安夜 · 八音盒时，可从本机载入对应录音。也可以添加其他音乐。切歌自动暂停上一首，当前曲目循环播放。

「极光初雪」「冬夜来信」为页面展示名，分别对应 13 秒视频原声与旧版贺卡配乐。

公开仓库不含上述四份第三方录音。要反复生成私用预览，可将有权使用的四份文件依次放在 `ajie-christmas/private-music/01.mp3` 至 `04.mp3`，运行 `python ajie-christmas/scripts/create.py private-preview --local-music`。此模式默认选中 01。对外发布请用上面的普通命令另行生成干净目录。

## 协议

阿杰原创技能说明和模板以 [MIT](LICENSE) 发布。使用或分发时请保留版权与许可声明。外部依赖与模型遵循各自许可，详见 [MediaPipe](https://github.com/google-ai-edge/mediapipe) 和 [Hand Landmarker](https://ai.google.dev/edge/mediapipe/solutions/vision/hand_landmarker)。
