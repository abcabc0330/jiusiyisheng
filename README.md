# 九死一生 · 高风险决策规则库与推演沙盘

把"九死一生"从一句形容危险的成语，做成一套可计算、可交互、可复用的决策工具：
**规则库（可读）+ 推演沙盘（可跑）+ 极限实验（可沉淀）**。

纯静态站点，零依赖，直接部署到 Cloudflare Pages / GitHub Pages / 任意静态托管。

## 页面

| 页面 | 说明 |
|---|---|
| `index.html` | 首页：定位、三大模块、精选规则、入口 |
| `rules.html` | 规则库：12 条高风险决策规则，破产/仓位/直觉陷阱/度量四类 |
| `sandbox.html` | 推演沙盘：6 个可调参数的蒙特卡洛模拟器（纯前端） |
| `experiments.html` | 极限实验集：残局挑战、概率悖论、自定义规则集 |
| `about.html` | 关于 / 方法论 / 使用步骤 / 边界声明 |

## 沙盘模型

1. **赌徒破产** — 有限本金 vs 目标线，模拟破产率并与理论公式对照
2. **生存衰减** — pⁿ：九死一生 0.9⁹ = 0.387
3. **俄罗斯轮盘** — 重复暴露的极限模型，累计生还曲线
4. **蒙特霍尔悖论** — 换门 2/3，支持自定义门数与主持人开门数
5. **期望值收敛** — 500 名玩家的收益分布直方图，看 EV 如何被方差掩盖
6. **凯利仓位** — 全凯利/半凯利/固定 10%/梭哈四条资金路径对照

所有计算在浏览器本地运行，不传数据、不依赖后端。

## 本地预览

```bash
python3 -m http.server 8917
# 打开 http://localhost:8917/
```

## 部署

- 仓库推送到 GitHub 后，Cloudflare Pages 连接该仓库即可自动部署。
- 构建命令留空（无构建步骤），输出目录为仓库根目录。
- 自定义域名：`jiusiyisheng.com` / `jiusiyisheng.cn` / `jiusiyisheng.cc`，在 Cloudflare Pages 项目的 Custom Domains 中绑定；DNS 由域名注册商处手动指向 Pages。

## 文件结构

```
index.html / rules.html / sandbox.html / experiments.html / about.html
css/site.css          设计系统（深色 risk-lab 视觉）
js/sandbox.js         六个推演引擎 + canvas 图表（无依赖）
docs/                 方案与验证记录
```

## 声明

本站内容为概率教育与规则研究，不构成任何投资、投注建议。
