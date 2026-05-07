# 运行所有Mermaid相关测试

Write-Host "=== Mermaid条件箭头语法修复测试方案 ==="
Write-Host ""

# 1. 检查Node.js环境
Write-Host "1. 检查Node.js环境..."
if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
    Write-Host "错误：未安装Node.js或未添加到PATH中"
    exit 1
}

if (-not (Get-Command npm -ErrorAction SilentlyContinue)) {
    Write-Host "错误：未安装npm或未添加到PATH中"
    exit 1
}

Write-Host "Node.js版本: $(node --version)"
Write-Host "npm版本: $(npm --version)"
Write-Host ""

# 2. 切换到项目目录
Set-Location -Path "d:/AndroidTest/20251120/feynman-platform-frontend"

# 3. 安装依赖（如果需要）
Write-Host "3. 检查并安装依赖..."
if (-not (Test-Path -Path "./node_modules")) {
    Write-Host "正在安装依赖..."
    npm install
}

# 4. 运行条件箭头语法测试
Write-Host ""
Write-Host "4. 运行条件箭头语法测试..."
node test-conditional-arrows.js

# 5. 启动开发服务器进行手动测试
Write-Host ""
Write-Host "5. 准备启动开发服务器..."
Write-Host "启动后可以通过以下URL测试Mermaid条件箭头语法："
Write-Host "- http://localhost:5173/mermaid-test (原始测试页面)"
Write-Host "- http://localhost:5173/simple-mermaid-test (简单测试页面)"
Write-Host ""

# 询问是否启动开发服务器
$startServer = Read-Host "是否启动开发服务器？(y/n)"
if ($startServer -eq 'y') {
    Write-Host "启动开发服务器..."
    npm run dev
} else {
    Write-Host "测试完成，未启动开发服务器。"
}

Write-Host ""
Write-Host "=== 测试方案执行完成 ==="