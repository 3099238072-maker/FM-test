// utils/audioUtils.js

/**
 * 分析音频文件基本信息
 * @param {Buffer} audioBuffer - 音频文件的Buffer数据
 * @returns {Object} 音频信息对象
 */
function getAudioInfo(audioBuffer) {
    // 简化版本的音频格式检测
    // 实际项目中可以使用更专业的库如node-wav, wavefile等
    
    // 检查是否为标准WAV格式
    const isWav = audioBuffer.length >= 12 && 
                 audioBuffer[0] === 0x52 && audioBuffer[1] === 0x49 && 
                 audioBuffer[2] === 0x46 && audioBuffer[3] === 0x46; // 'RIFF'
    
    // 尝试检测音频参数
    // 注意：这只是一个基础的检测方法，对于复杂的音频文件可能不够准确
    let sampleRate = 16000; // 默认使用16000Hz
    let channels = 1; // 默认假设为单声道
    
    // 解析WAV头部信息（如果可能）
    if (isWav && audioBuffer.length >= 44) {
        // 提取采样率（字节 24-27）
        sampleRate = audioBuffer.readUInt32LE(24);
        
        // 提取通道数（字节 22-23）
        channels = audioBuffer.readUInt16LE(22);
    }
    
    return {
        isWav: isWav,
        sampleRate: sampleRate,
        channels: channels,
        bufferLength: audioBuffer.length,
        estimatedDuration: estimateAudioDuration(audioBuffer, sampleRate, channels),
        formatWarning: !isWav ? '可能不是标准WAV格式' : (channels > 1 ? '检测到多声道音频' : null)
    };
}

/**
 * 估计音频时长
 * @param {Buffer} buffer - 音频数据
 * @param {number} sampleRate - 采样率
 * @param {number} channels - 通道数
 * @returns {number} 估计的音频时长（秒）
 */
function estimateAudioDuration(buffer, sampleRate, channels) {
    // 对于PCM数据，假设每个样本2字节
    const bytesPerSample = 2;
    const dataSize = buffer.length;
    
    // 时长 = 总字节数 / (采样率 * 通道数 * 每个样本字节数)
    const duration = dataSize / (sampleRate * channels * bytesPerSample);
    
    return Math.max(0, Math.round(duration * 1000) / 1000); // 保留3位小数
}

/**
 * 准备音频数据用于百度AI语音识别
 * @param {Buffer} audioBuffer - 原始音频数据
 * @returns {Object} 准备结果
 */
function prepareAudioForBaiDuAI(audioBuffer) {
    const audioInfo = getAudioInfo(audioBuffer);
    const issues = [];
    
    // 检查音频格式要求
    if (!audioInfo.isWav) {
        issues.push('推荐使用标准WAV格式');
    }
    
    if (audioInfo.channels > 1) {
        issues.push('推荐使用单声道(1channel)音频');
    }
    
    // 检查采样率
    const supportedRates = [8000, 16000];
    if (!supportedRates.includes(audioInfo.sampleRate)) {
        issues.push(`采样率 ${audioInfo.sampleRate}Hz 可能不被完全支持，推荐使用 8000Hz 或 16000Hz`);
    }
    
    // 检查音频文件大小（百度AI有大小限制，一般建议不超过10MB）
    const maxSizeMB = 10;
    const currentSizeMB = audioInfo.bufferLength / (1024 * 1024);
    if (currentSizeMB > maxSizeMB) {
        issues.push(`音频文件大小 ${currentSizeMB.toFixed(2)}MB 超过推荐大小 ${maxSizeMB}MB`);
    }
    
    // 检查音频时长（百度AI有时间限制，一般建议不超过60秒）
    const maxDuration = 60;
    if (audioInfo.estimatedDuration > maxDuration) {
        issues.push(`音频时长 ${audioInfo.estimatedDuration}秒 超过推荐时长 ${maxDuration}秒`);
    }
    
    // 返回准备结果
    return {
        success: issues.length === 0,
        message: issues.length > 0 ? 
            `音频格式检查发现以下问题: ${issues.join('; ')}` : 
            '音频格式基本符合百度AI要求',
        audioInfo: audioInfo,
        recommendations: issues
    };
}

/**
 * 获取最佳的识别参数
 * @param {Object} audioInfo - 音频信息
 * @returns {Object} 推荐的识别参数
 */
function getBestRecognitionParams(audioInfo) {
    // 百度AI正式支持的采样率：8000Hz和16000Hz
    let sampleRate = audioInfo.sampleRate;
    
    // 选择最合适的采样率
    // 如果原始采样率接近16000Hz，优先使用16000Hz
    // 否则使用8000Hz
    if (![8000, 16000].includes(sampleRate)) {
        // 根据原始采样率选择最接近的支持的采样率
        if (sampleRate >= 12000) {
            sampleRate = 16000;
        } else {
            sampleRate = 8000;
        }
    }
    
    // 返回推荐参数
    return {
        sampleRate: sampleRate,
        language: 'zh', // 中文识别
        accent: 1,      // 普通话
        format: audioInfo.isWav ? 'wav' : 'pcm', // 根据文件格式选择
        channels: Math.min(audioInfo.channels, 1) // 百度AI优先使用单声道
    };
}

/**
 * 生成音频错误的详细推荐措施
 * @param {Array} errors - 错误信息数组
 * @returns {Array} 推荐的解决措施
 */
function generateAudioRecommendations(errors) {
    const baseRecommendations = [];
    const specificRecommendations = [];
    
    // 分析错误信息
    if (errors && errors.length > 0) {
        const errorCodes = errors.map(err => err.errorCode);
        const uniqueErrorCodes = [...new Set(errorCodes)];
        const isAllSamplingRateFailed = errors.every(err => err.rate && err.success === false);
        
        // 针对特定错误码的建议
        if (uniqueErrorCodes.includes(3307)) {
            specificRecommendations.push(
                '错误码3307: 音频质量问题，请在安静环境中重新录制',
                '确保说话清晰且语速适中，避免背景噪音',
                '检查麦克风连接和录音设置是否正确',
                '尝试调整录音音量至合适水平'
            );
        }
        
        if (uniqueErrorCodes.includes(3302)) {
            specificRecommendations.push(
                '错误码3302: 参数无效，请确保音频格式完全符合百度AI要求',
                '使用专业音频工具创建标准WAV格式(16kHz, 单声道, 16bit PCM)',
                '检查音频文件是否损坏，尝试重新保存音频'
            );
        }
        
        // 采样率相关建议
        if (isAllSamplingRateFailed) {
            specificRecommendations.push('尝试使用音频转换工具将音频转换为16kHz采样率');
        }
    }
    
    // 基础建议
    baseRecommendations.push(
        '请使用标准WAV格式文件(16kHz, 单声道, 16bit PCM)',
        '确保音频文件大小不超过10MB',
        '确保音频时长不超过60秒',
        '确保音频文件未损坏且包含有效的音频数据'
    );
    
    // 返回合并后的建议（特定建议优先）
    return [...specificRecommendations, ...baseRecommendations];
}

module.exports = {
    getAudioInfo,
    prepareAudioForBaiDuAI,
    getBestRecognitionParams,
    generateAudioRecommendations
};