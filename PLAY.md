# Breakline 离线版

双击 index.html 即可在桌面 Chrome 或 Edge 中游玩。保留五首音乐，默认图像由 src/artwork.js 生成，运行和构建都无需原始图片。复制源码时请保留目录结构。

## 生成单文件

安装 Node.js 24 后在本目录执行以下命令。构建不需要 npm 包。

```
node build.cjs Breakline-clean.html
```

## 使用自己的 JPEG 图片

在本目录下按需添加以下文件。只放一张也可以，编号对应印刷版本，不会移动其他卡号。

- assets/custom/cards/0.jpg 至 250.jpg，建议宽高比 43:60
- assets/custom/cards/back.jpeg
- assets/custom/art/campaign-allied.jpg 和 campaign-axis.jpg
- assets/custom/art/mode-campaign.jpg 和 mode-skirmish.jpg
- assets/custom/art/pack-first-strike.jpg

```
node build.cjs Breakline-custom.html --custom
```

打开生成的 Breakline-custom.html 查看替换效果。index.html 始终使用默认模板。缺少的文件自动回退，损坏的 JPEG 请移除后重建。请勿将私人资源或包含它们的单文件放入公开仓库。

## 存档

存档保存在浏览器 localStorage 中。更换浏览器或本地文件路径时可能使用不同的存储空间，请保留原文件与浏览器数据。此版仅剥离图片，仍包含原有名称、卡牌文字与游戏数据。
