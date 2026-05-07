// baiduAiConfig.example.js
// 后端百度AI配置示例文件
// 注意：这只是一个示例，实际实现应该在后端服务器上

// 在实际后端中，应该使用dotenv库加载环境变量
// require('dotenv').config();

/**
 * 百度AI配置
 * 在实际后端中，这些值将从环境变量中读取
 */
const baiduAiConfig = {
  // 从环境变量中读取配置
  appId: process.env.BAIDU_APP_ID,
  apiKey: process.env.BAIDU_API_KEY,
  secretKey: process.env.BAIDU_SECRET_KEY,
  
  // 语音识别配置
  speechConfig: {
    dev_pid: 1537, // 1537表示中文普通话
    cuid: 'feynman-learning-platform',
    rate: 16000, // 采样率
    channel: 1, // 单声道
    format: 'wav' // 音频格式
  }
};

/**
 * 初始化百度AI客户端
 */
const initBaiduAiClient = () => {
  try {
    // 这里是示例代码，实际后端中应该使用百度AI的Node.js SDK
    const AipSpeechClient = require('baidu-aip-sdk').speech;
    
    // 创建语音识别客户端实例
    const client = new AipSpeechClient(
      baiduAiConfig.appId,
      baiduAiConfig.apiKey,
      baiduAiConfig.secretKey
    );
    
    return client;
  } catch (error) {
    console.error('初始化百度AI客户端失败:', error);
    return null;
  }
};

/**
 * 语音识别函数示例
 * @param {Buffer} audioData - 音频数据
 * @returns {Promise<string>} - 识别结果
 */
const recognizeSpeech = async (audioData) => {
  const client = initBaiduAiClient();
  if (!client) {
    throw new Error('百度AI客户端初始化失败');
  }
  
  try {
    // 调用百度AI语音识别API
    const result = await client.recognize(
      audioData.toString('base64'),
      baiduAiConfig.speechConfig.format,
      baiduAiConfig.speechConfig.rate,
      {
        dev_pid: baiduAiConfig.speechConfig.dev_pid,
        cuid: baiduAiConfig.speechConfig.cuid
      }
    );
    
    if (result.err_no === 0) {
      return result.result.join('');
    } else {
      throw new Error(`百度AI识别失败: ${result.err_msg}`);
    }
  } catch (error) {
    console.error('语音识别失败:', error);
    throw error;
  }
};

module.exports = {
  baiduAiConfig,
  initBaiduAiClient,
  recognizeSpeech
};

/*
使用说明：
1. 在后端项目中安装百度AI SDK：npm install baidu-aip-sdk
2. 安装dotenv：npm install dotenv
3. 创建.env文件（参考前端.env文件内容）
4. 在后端代码中使用这些配置进行语音识别
*/