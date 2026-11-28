# 今日事

一个安静、离线、只存在手机里的每日任务与课表 App。

- 每天一张清单，完成一件就轻一点
- 导入学校课表，首页直接看今天有什么课
- 考研倒计时、任务优先级、备份恢复
- **没有网络权限**，没有账号，没有广告
- Android 7.0+，安装包不到 80 KB

![主界面](docs/screenshot-main.png)

<img src="docs/screenshot-week.png" width="360" alt="本周课表">

## 功能

- 每日任务：添加、完成、编辑、删除、撤销
- 左右滑动切换前一天/后一天
- 完成前二次确认，附带一句鼓励
- 已完成任务可恢复
- 任务优先级：任意数字 1–999，越小越靠前
- 考研目标：梦校 + 考试日期 + 首页倒计时
- 课程表：导入 `.ics` 文件，首页显示当天课程
- 本周课表、课程详情、考试/调休补课标记
- 已结束的课自动从首页消失，周课表保留回看
- 浅色 / 深色 / 跟随系统
- 本地备份导出、导入（包含任务、课表、考研目标）

## 下载

请到仓库的 **Releases** 页面下载最新 APK：

[下载最新版本](../../releases/latest)

> 安装包使用本地签名，首次安装需要允许“未知来源”。  
> 正式版 APK 使用维护者的私有签名密钥，源码自行构建出的 APK 不能覆盖安装正式版。

## 为什么是离线 App

很多任务 App 需要登录、同步、联网，甚至读取通讯录和位置。

今日事只申请了一个权限：`VIBRATE`（完成任务时轻微震动）。

- 没有 `INTERNET` 权限
- 任务、课表只存在本机
- 没有第三方统计 SDK
- 导出、导入通过 Android 系统文件选择器完成

系统级备份、手动分享备份文件等行为由你控制。

## 安装与使用

1. 下载 APK 并安装
2. 打开 App，底部输入任务
3. 设置 → 课程表 → 选择 `.ics` 课表
4. 设置 → 考研目标，填写梦校和考试日期

更详细的说明见 [安装与使用说明](docs/usage.md)。

## 导入课表

支持学校或课程表 App 导出的 `.ics` 文件，例如每条课程包含：

- `SUMMARY`：课程名
- `DTSTART` / `DTEND`：上课时间
- `LOCATION`：教室
- `DESCRIPTION`：教师、周次、节次、课程号等可选字段

目前不支持直接登录学校教务系统，也不保存账号密码。新课表重新导出、导入即可。

> 不要把个人课表 `.ics` 提交到仓库，`.gitignore` 已忽略 `*.ics`。

## 开发与构建

### 网页预览

`web/index.html` 是完整应用，单文件、无构建依赖。

```bash
# 任选一种
npx serve web
# 或者直接用浏览器打开 web/index.html
```

### Android APK

构建脚本是 Windows PowerShell，需要：

- Windows 10/11
- JDK 17
- Android SDK
  - build-tools `35.0.0`
  - platform `android-34`

```powershell
$env:JAVA_HOME = "C:\Program Files\Java\jdk-17"
$env:ANDROID_SDK_ROOT = "$env:LOCALAPPDATA\Android\Sdk"

powershell -ExecutionPolicy Bypass -File .\android\build.ps1
```

也可以显式传参：

```powershell
.\android\build.ps1 -JdkHome "C:\path\to\jdk" -AndroidSdk "D:\Android\android-sdk"
```

构建完成后会在仓库根目录生成 `jinrishi.apk`。

脚本会生成一个本地测试签名 `android/keystore/local.jks`，仅用于开发。  
发布正式版时请使用你自己的签名密钥，且不要把它提交到仓库。

### 项目结构

```
web/index.html                 # 单文件应用（界面、逻辑、样式）
android/app/                   # WebView 壳、Manifest、图标资源
android/build.ps1              # Windows 构建脚本
android/make_icons.py          # 生成启动图标
docs/                          # README 截图和说明
```

## 数据与备份

数据保存在 WebView 的本地存储中。卸载 App 或清除应用数据会删除数据。

设置 → 导出备份 会生成一个 JSON 文件，包含：

- 所有日期的任务
- 考研目标
- 已导入的课程表

导入备份是整体替换，请确认后再操作。

## 贡献

欢迎提交 Issue 和 Pull Request：

- 发现 Bug：请附上 Android 版本、手机型号和复现步骤
- 想要新功能：先开 Issue 描述使用场景
- 提交代码：保持单文件、离线、无第三方统计的路线

## License

[MIT](LICENSE)

“今日事”是一个独立的小项目，与任何学校、教务系统或课程表 App 没有关联。
