# PowerShell脚本 - 运行Mermaid语法测试

Write-Host "开始运行Mermaid语法测试..."
Write-Host "======================================="

# 检查Node.js是否安装
if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
    Write-Host "错误: Node.js未安装或不在PATH中。请安装Node.js后再运行此脚本。" -ForegroundColor Red
    exit 1
}

# 切换到脚本目录
Set-Location "d:/AndroidTest/20251120/feynman-platform-frontend"

# 运行测试脚本
Write-Host "正在运行测试脚本..."
node test-mermaid.js

Write-Host "======================================="
Write-Host "测试完成!" -ForegroundColor Green