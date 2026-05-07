# 检查Node.js是否安装
if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
    Write-Host "错误：未安装Node.js或未添加到PATH中"
    exit 1
}

# 检查npm是否安装
if (-not (Get-Command npm -ErrorAction SilentlyContinue)) {
    Write-Host "错误：未安装npm或未添加到PATH中"
    exit 1
}

# 切换到前端项目目录
Set-Location -Path "d:/AndroidTest/20251120/feynman-platform-frontend"

# 安装依赖（如果node_modules不存在）
if (-not (Test-Path -Path "./node_modules")) {
    Write-Host "正在安装依赖..."
    npm install
}

# 启动开发服务器
Write-Host "启动前端开发服务器..."
npm run dev# 前端开发服务器启动脚本

Write-Host "启动前端开发服务器..."
Write-Host "======================================="

# 检查Node.js是否安装
if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
    Write-Host "错误: Node.js未安装或不在PATH中。请安装Node.js后再运行此脚本。" -ForegroundColor Red
    exit 1
}

# 检查npm是否安装
if (-not (Get-Command npm -ErrorAction SilentlyContinue)) {
    Write-Host "错误: npm未安装或不在PATH中。请确保Node.js已正确安装。" -ForegroundColor Red
    exit 1
}

# 切换到前端目录
Set-Location "d:/AndroidTest/20251120/feynman-platform-frontend"

# 安装依赖（如果需要）
if (-not (Test-Path "node_modules")) {
    Write-Host "正在安装依赖..."
    npm install
    if ($LASTEXITCODE -ne 0) {
        Write-Host "错误: 依赖安装失败。请检查网络连接和package.json配置。" -ForegroundColor Red
        exit 1
    }
}

# 启动开发服务器
Write-Host "正在启动开发服务器..."
npm run dev

Write-Host "======================================="
Write-Host "开发服务器已启动!" -ForegroundColor Green