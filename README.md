简体中文 | [English](README-en_US.md)

# ✨ OreUI Port ✨

[**Spectrollay-OreUI/Port**](https://github.com/Spectrollay-OreUI/Port)

### Minecraft 基岩版 OreUI 的浏览器移植研究项目

> [!IMPORTANT]
> 本仓库为个人独立开展的技术研究与学习项目，仅用于研究 OreUI、Gameface 与标准 Web 技术之间的兼容性，不是 Minecraft 官方项目，与 Mojang Studios、Microsoft 或 Coherent Labs 无从属、合作或授权关系。本项目不是游戏本体，不提供真实游戏、账号登录、联机、购买或兑换服务。
>
> 本仓库仅提供独立编写的兼容层、模拟数据及工具，不分发 Minecraft 安装包或原版 UI 资源。Minecraft、OreUI、Gameface 及相关商标、代码、字体、图片、音视频等内容的权利归各自权利人所有。请使用自己合法取得且有权使用的游戏资源，并遵守相应许可及使用条款；不要将导入或生成的原版资源提交到公开仓库。

---

## 📚 项目简介

OreUI Port 尝试将 Minecraft 基岩版中基于 Gameface 的 OreUI 前端运行在标准浏览器中。与基于设计理念重新制作组件的 [OreUI](https://github.com/Spectrollay-OreUI/OreUI) 项目不同，本项目尽可能保留游戏内实际的 HTML、CSS、JavaScript、纹理与字体，通过独立的兼容运行时模拟其原生依赖。

项目处于早期研究阶段（v0.1），支持范围取决于导入的游戏版本及原生接口的适配情况。

---

## ✨ 功能特性

- 原版资源导入：从 APK、ZIP 或解包目录读取 HBUI、语言文件，恢复纹理图集及部分物品纹理。
- Gameface 兼容：适配布局默认值、动态像素属性、Shadow DOM、模型同步、表达式和数据绑定。
- 游戏接口模拟：提供 Facet、Query、Command、Router 以及本地状态，保留原版组件和页面过渡动画。
- 菜单与设置：主菜单、世界列表、新建与编辑世界、游戏设置、新玩家引导、档案及部分社交界面。
- 游戏内 UI：物品栏、装备、容器、基础合成、配方书及示例烧炼流程。
- 独立资源管理：原始资源保留在 `original/`，浏览器适配产物由工具自动生成。
- 开发检查：路由目录、接口审计、浏览器渲染检查及交互回归测试。

部分设置只模拟数值，物品与世界数据不是游戏存档。市场、Realms、数据驱动 UI 和部分容器仍有不完整的页面或交互；原版缺少入口或空实现的页面无法仅通过兼容层恢复。不同版本的兼容性并不保证。

---

## 🚀 快速开始

### 环境要求

- Node.js 18 或更新版本（推荐当前 LTS）
- Python 3.10 或更新版本
- Pillow（用于图集和纹理处理）
- 支持现代 Web 标准的浏览器（推荐 Chromium 系列）
- 自行准备包含 `gui/dist/hbui` 与 `oreui/texts` 的 Minecraft 基岩版资源

### 导入资源

在仓库根目录打开终端。Windows：

```powershell
py -m pip install Pillow
py tools/import.py "path/to/minecraft.apk"
```

Linux / macOS：

```bash
python3 -m pip install Pillow
python3 tools/import.py "path/to/minecraft.apk"
```

也可传入 ZIP 或已经解包的资源目录。解包目录须包含 `hbui/`，或保留游戏资源的目录层级；语言资源可单独导入（`--texts-from "path/to/resources"`）。如果新资源不含语言文件，导入器会保留先前导入的语言文件（可能存在版本差异）；全新安装缺少语言时显示未翻译的键。Windows 可将安装包拖到 `import.bat`。不需要安装 NPM 运行依赖。

若原版资源中还包含其他 `hbui-*` 入口目录，导入器会原样保存在 `original/` 的对应子目录下，并在本机服务生成可访问的入口。首页根据本地目录自动显示这些入口；没有对应目录时不会显示。手动添加或替换资源目录后可运行 `py tools/import.py` 并重启服务。所有原版资源与生成副本均不提交到仓库。

### 启动项目

```bash
npm start
```

打开 [http://127.0.0.1:8765/](http://127.0.0.1:8765/)，在入口页选择原版页面、语言及路由参数。Windows 也可以双击 `start.bat`。服务默认只监听本机回环地址。首页提供资源状态、快捷入口、路由搜索、入口筛选及参数编辑。

### 更新资源及运行时

替换游戏版本时重新执行导入命令；只更新本项目源码时，保留 `original/` 并运行 `py tools/import.py`（其他系统使用 `python3`），重新启动服务。仅编辑兼容层时可运行 `py tools/build-runtime.py`。导入器会在生成副本中进行必要的资源路径转换、脚本注入及已识别构建的有限兼容修补，不修改原版资源。未知版本可能需要新的适配。

---

## 🛠️ 使用说明

路由目录根据导入资源自动生成。带参数的路由使用本地示例参数，可在入口页修改。部分路由是弹窗、流程中转或依赖前置操作的子页面；应优先从原版界面进入，而非只通过独立地址判断其可用性。

| 参数 | 说明 |
| --- | --- |
| `route` | 原版路由，如 `/main-menu` |
| `lang` | 已导入的语言标识，如 `zh_CN` |
| `animations=0` | 仅用于调试时关闭动画，默认保留原版动画 |
| `offline=1` | 预览部分离线状态 |
| `original=1` | 保留适配器所识别的原版限制分支；并非关闭所有兼容层 |

本地设置、世界及服务器地址簿可在浏览器中保存；清除站点数据会删除这些本地记录。真实账号、付款和游戏网络服务不在项目范围内。物品、故事等部分模拟状态仅保留在当前运行期间。

---

## 🧩 项目结构

```text
original/            # 本地原版资源（不提交）
public/              # 入口和生成的浏览器运行资源
runtime/
  gameface/          # Gameface 通用兼容层
  minecraft/         # 游戏接口与本地模拟后端
  resources/         # 动态资源解析
  ...
tools/               # 导入、构建、审计与交互测试
tests/               # 单元测试
server.mjs           # 本地 HTTP 服务
```

`public/hbui/`、`public/lang/` 及资源清单均由导入工具生成，不属于仓库源码。`public/runtime.js` 和 `public/runtime.css` 由独立的 `runtime/` 模块生成。

---

## 🔬 开发与检查

```bash
npm run check
```

浏览器测试需额外安装 Playwright：

```bash
python -m pip install playwright
python -m playwright install chromium
```

如使用系统 Chromium，可通过 `CHROMIUM` 环境变量指定执行文件。导入资源后执行：

```bash
python tools/audit-bundle.py
python tools/visual-audit.py
python tools/browser-regression-test.py
python tools/world-regression-test.py
python tools/settings-inventory-test.py
python tools/new-player-path-test.py
python tools/release-regression-test.py
```

视觉审计默认独立初始化每个路由，可用 `--screenshots screenshots` 保存截图，或提供路由前缀缩小范围。结果仅为诊断，不代表完整交互或官方像素级一致性认证。

浏览器开发者工具中可使用 `oreui.log`、`Array.from(oreui.missing)`、`oreui.getFacet(name)` 和 `oreui.go(route)` 研究原版接口。不要在预览中输入真实账号或支付信息。

---

## 📖 技术参考

- [Mojang Ore UI](https://github.com/Mojang/ore-ui)
- [Coherent Gameface 官方文档](https://docs.coherent-labs.com/cpp-gameface/)
- [Gameface 浏览器差异](https://docs.coherent-labs.com/cpp-gameface/what_is_gfp/htmlfeaturesupport/)
- [Gameface 数据模拟](https://docs.coherent-labs.com/cpp-gameface/content_development/mockgamedata/)
