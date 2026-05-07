# 语音识别服务说明

## 模拟服务实现

本项目使用了一个模拟的语音识别服务，用于在没有真实后端API的情况下测试录音和转录功能。这个模拟服务实现了以下功能：

1. 接收音频文件并返回模拟的转录结果
2. 模拟网络延迟和处理时间
3. 提供一些与知识点相关的示例转录内容

## 模拟服务文件

- `speechRecognitionService.js`: 模拟的语音识别服务，提供音频转录功能

## 如何使用

在前端组件中，我们已经配置了录音功能并连接到这个模拟服务：

1. 点击"开始录音"按钮录制音频
2. 点击"停止录音"按钮结束录音
3. 系统会自动上传音频并使用模拟服务生成转录结果

## 切换到真实后端

当后端API准备好后，可以通过以下步骤切换到真实的后端服务：

1. 取消 `FeynmanRecordPage.jsx` 中被注释掉的实际API调用代码
2. 注释掉或移除对模拟服务的调用
3. 确保后端服务器正在运行，并且已经实现了 `/api/audio/transcribe` 端点

## 实际后端实现说明

实际后端应该：
1. 使用 `multer` 中间件处理音频文件上传
2. 实现 `/api/audio/transcribe` 端点接收上传的音频
3. 调用百度AI或其他语音识别服务进行转录
4. 返回转录结果给前端

示例后端路由配置如下：

```javascript
// routes/audio.js
const express = require('express');
const router = express.Router();
const multer = require('multer');
const auth = require('../middleware/auth');
const { transcribeAudio } = require('../controllers/baiduAiController');

// 配置multer使用内存存储
const upload = multer({ storage: multer.memoryStorage() });

// 上传音频并进行语音识别的路由
router.post(
    '/transcribe',
    auth,
    upload.single('audio'),
    transcribeAudio
);

module.exports = router;
```

然后在主应用文件中注册这个路由：

```javascript
// index.js
app.use('/api/audio', require('./routes/audio'));
```