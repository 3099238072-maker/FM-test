// src/services/speechRecognitionService.js
// 百度AI语音识别服务，对接后端API进行真实语音识别
import apiClient from '../api/axios';

// 配置日志级别
export const LOG_LEVELS = {
  NONE: 0,
  ERROR: 1,
  WARNING: 2,
  INFO: 3,
  DEBUG: 4
};

let logLevel = LOG_LEVELS.DEBUG; // 临时提高日志级别以便调试

export const setLogLevel = (level) => {
  logLevel = level;
};

const log = (message, level = LOG_LEVELS.INFO) => {
  if (level <= logLevel) {
    let prefix = '';
    switch (level) {
      case LOG_LEVELS.ERROR:
        prefix = '[ERROR]';
        console.error(`${prefix} speechRecognitionService: ${message}`);
        return;
      case LOG_LEVELS.WARNING:
        prefix = '[WARNING]';
        console.warn(`${prefix} speechRecognitionService: ${message}`);
        return;
      case LOG_LEVELS.INFO:
        prefix = '[INFO]';
        break;
      case LOG_LEVELS.DEBUG:
        prefix = '[DEBUG]';
        break;
    }
    console.log(`${prefix} speechRecognitionService: ${message}`);
  }
};

/**
 * 使用后端百度AI语音识别服务处理音频文件
 * @param {Blob} audioBlob - 音频文件Blob对象
 * @param {string} knowledgePointId - 知识点ID（可选）
 * @returns {Promise<Object>} - 包含转录结果的对象
 */
export const transcribeAudio = async (audioBlob, knowledgePointId = '') => {
  try {
    // 详细记录音频文件信息
    log(`接收到音频文件进行转录: {size: ${audioBlob.size} bytes, type: '${audioBlob.type}', knowledgePointId: '${knowledgePointId}'}`, LOG_LEVELS.DEBUG);
    
    // 验证音频Blob对象
    if (!audioBlob || !(audioBlob instanceof Blob)) {
      throw new Error('无效的音频文件对象');
    }
    
    // 创建FormData对象，用于上传文件
    const formData = new FormData();
    // 确保文件名以.wav结尾，符合后端期望
    const fileName = `audio-recording-${Date.now()}.wav`;
    
    // 直接使用音频Blob对象，确保正确设置文件名和类型
    formData.append('audio', audioBlob, fileName);
    log(`已创建FormData，文件名: ${fileName}, 类型: ${audioBlob.type}, 大小: ${audioBlob.size} bytes`, LOG_LEVELS.DEBUG);
    
    // 验证FormData内容
    for (const pair of formData.entries()) {
      log(`FormData条目: ${pair[0]} - ${pair[1].constructor.name}, 大小: ${pair[1].size} bytes`, LOG_LEVELS.DEBUG);
    }
    
    // 如果提供了知识点ID，也一并上传
    if (knowledgePointId) {
      formData.append('knowledgePointId', knowledgePointId);
      log(`已添加知识点ID: ${knowledgePointId}`, LOG_LEVELS.DEBUG);
    }

    // 调用后端API进行语音识别
    log('准备发送API请求到后端语音识别服务...', LOG_LEVELS.INFO);
    const startTime = Date.now();
    
    try {
      // 重要：不要设置Content-Type，让浏览器自动设置正确的multipart/form-data边界
      const config = {
        timeout: 30000, // 30秒超时
        headers: {
          // 明确设置为undefined，确保axios不会使用默认的Content-Type
          'Content-Type': undefined
        }
      };
      
      const response = await apiClient.post('/audio/transcribe', formData, config);
      
      const duration = Date.now() - startTime;
      log(`API请求成功，耗时: ${duration}ms`, LOG_LEVELS.INFO);
      log(`后端返回数据: ${JSON.stringify(response.data)}`, LOG_LEVELS.DEBUG);
      
      // 处理后端返回的结果，确保正确处理数组格式
      let transcribedText = '转录结果为空';
      
      // 首先检查data.data.text字段（后端实际返回的主要字段）
      if (response.data.data && response.data.data.text) {
        transcribedText = response.data.data.text;
        log(`处理response.data.data.text字段: "${transcribedText}"`, LOG_LEVELS.DEBUG);
      }
      // 然后检查response.data中的result字段（百度AI可能返回的格式）
      else if (response.data.result) {
        if (Array.isArray(response.data.result)) {
          // 处理百度AI返回的数组格式结果
          transcribedText = response.data.result.join(' ') || '转录结果为空';
          log(`处理数组格式结果: [${response.data.result}] -> "${transcribedText}"`, LOG_LEVELS.DEBUG);
        } else if (typeof response.data.result === 'string') {
          transcribedText = response.data.result;
          log(`处理字符串格式结果: "${transcribedText}"`, LOG_LEVELS.DEBUG);
        } else {
          // 其他格式转换为字符串
          transcribedText = String(response.data.result);
          log(`处理其他格式结果: ${typeof response.data.result} -> "${transcribedText}"`, LOG_LEVELS.DEBUG);
        }
      }
      
      return {
        success: true,
        result: transcribedText,
        audioInfo: {
          size: audioBlob.size,
          type: audioBlob.type
        },
        timestamp: new Date().toLocaleString('zh-CN'),
        processingTime: duration
      };
    } catch (apiError) {
      // API调用失败，返回真实错误，不使用任何模拟数据
      const errorDetails = {
        message: apiError.message,
        response: apiError.response ? {
          status: apiError.response.status,
          statusText: apiError.response.statusText,
          data: apiError.response.data
        } : null,
        request: apiError.request ? '请求对象存在' : null,
        config: apiError.config ? {
          method: apiError.config.method,
          url: apiError.config.url,
          timeout: apiError.config.timeout
        } : null
      };
      
      log(`API调用失败: ${JSON.stringify(errorDetails)}`, LOG_LEVELS.ERROR);
      
      // 抛出更详细的错误信息
      const errorResponse = {
        success: false,
        error: apiError.response ? 
          `服务器错误: ${apiError.response.status} ${apiError.response.statusText}` : 
          `请求错误: ${apiError.message}`,
        details: apiError.response?.data || {
          message: '无法连接到服务器，请检查网络连接和服务状态',
          errorType: apiError.code || 'unknown',
          originalError: apiError.message
        },
        timestamp: new Date().toLocaleString('zh-CN')
      };
      
      throw errorResponse;
    }
    
  } catch (error) {
    // 记录详细的错误信息
    const errorLog = error.success === false ? error : error;
    log(`转录请求失败: ${JSON.stringify(errorLog)}`, LOG_LEVELS.ERROR);
    
    // 如果是我们自己抛出的结构化错误，直接返回
    if (error.success === false) {
      return error;
    }
    
    // 其他未知错误
    const unknownError = {
      success: false,
      error: `语音识别服务调用失败: ${error.message || '未知错误'}`,
      details: {
        message: error.message || '未知错误',
        stack: error.stack ? error.stack.substring(0, 500) : '无堆栈信息'
      },
      timestamp: new Date().toLocaleString('zh-CN')
    };
    
    throw unknownError;
  }
};

/**
 * 检查浏览器是否支持Web Speech API（保留此函数以保持兼容性）
 * @returns {boolean} - 是否支持
 */
export const isSpeechRecognitionSupported = () => {
  return 'webkitSpeechRecognition' in window || 'SpeechRecognition' in window;
};

/**
 * 兼容性转录功能（保持函数名以兼容现有代码）
 * @param {Blob} audioBlob - 音频文件Blob对象
 * @param {string} knowledgePointId - 知识点ID（可选）
 * @returns {Promise<Object>} - 转录结果
 */
export const transcribeAudioFallback = async (audioBlob, knowledgePointId = '') => {
  return transcribeAudio(audioBlob, knowledgePointId); // 直接使用相同的转录功能
};

/**
 * 验证音频文件格式
 * @param {File} file - 音频文件
 * @returns {Object} 包含验证结果的对象
 */
export const validateAudioFile = (file) => {
  // 允许的音频格式
  const allowedTypes = ['audio/wav', 'audio/mp3', 'audio/mpeg', 'audio/ogg'];
  
  // 最大文件大小 (50MB)
  const maxSize = 50 * 1024 * 1024;
  
  // 检查文件类型
  if (!allowedTypes.includes(file.type)) {
    return {
      isValid: false,
      message: `不支持的文件类型。请上传 WAV, MP3, 或 OGG 格式的音频文件。`
    };
  }
  
  // 检查文件大小
  if (file.size > maxSize) {
    return {
      isValid: false,
      message: '文件太大。请上传小于50MB的音频文件。'
    };
  }
  
  return {
    isValid: true,
    message: '文件格式正确。'
  };
};

export default {
  transcribeAudio,
  transcribeAudioFallback,
  isSpeechRecognitionSupported,
  validateAudioFile,
  setLogLevel,
  LOG_LEVELS
};