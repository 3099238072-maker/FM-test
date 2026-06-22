// controllers/baiduAiController.js
const express = require('express');
const router = express.Router();
const AipSpeechClient = require("baidu-aip-sdk").speech;
const { prepareAudioForBaiDuAI, getBestRecognitionParams, getAudioInfo, generateAudioRecommendations } = require('../utils/audioUtils');
const { queryVectorStore } = require('../services/vectorStoreService');
const { PromptTemplate } = require("@langchain/core/prompts");
// Removed unused imports

// 引入智谱AI的聊天模型
const { ChatZhipuAI } = require("@langchain/community/chat_models/zhipuai");
console.log("✅ 从@langchain/community导入ChatZhipuAI成功");

// 配置常量 - 便于统一管理
const AUDIO_CONFIG = {
    FORMAT: 'wav',
    RATE: 16000, // 标准采样率
    CHANNEL: 1, // 单声道，百度ASR要求
    DEV_PID: 1536, // 普通话模型
    MAX_SIZE_MB: 10, // 最大文件大小限制
    CUID: 'feynman_platform',
    LAN: 'zh' // 中文
};

// 从环境变量中获取凭证
const APP_ID = process.env.BAIDU_APP_ID;
const API_KEY = process.env.BAIDU_API_KEY;
const SECRET_KEY = process.env.BAIDU_SECRET_KEY;

// 验证凭证是否存在
if (!APP_ID || !API_KEY || !SECRET_KEY) {
    console.error('❌❌ 百度AI凭证不完整，请检查环境变量配置');
    console.error('   需要配置: BAIDU_APP_ID, BAIDU_API_KEY, BAIDU_SECRET_KEY');
}

// 新建一个AipSpeechClient对象
const client = new AipSpeechClient(APP_ID, API_KEY, SECRET_KEY);

// 初始化智谱AI的聊天模型
let chatModel;
try {
    // 检查必要的环境变量
    if (!process.env.ZHIPU_API_KEY) {
        throw new Error('缺少必要的智谱AI配置：ZHIPU_API_KEY');
    }
    
    // 初始化模型
    chatModel = new ChatZhipuAI({
        apiKey: process.env.ZHIPU_API_KEY,
        model: "glm-4-flash", // 选择模型（glm-4-flash免费、速度快，适合测试）
        temperature: 0.1, // 控制输出随机性（0.1表示更稳定）
    });
    console.log("✅ 智谱AI聊天模型初始化成功");
} catch (error) {
    console.error("❌ 智谱AI聊天模型初始化失败:", error);
    console.error("   详细信息:", error.stack);
    throw error; // 直接抛出错误，不再使用备用方案
}

// 原有的备用方案已移除，现在统一使用智谱AI模型

// 测试路由：验证recommendedActions字段是否能正确传递
router.get('/test-recommendations', (req, res) => {
  console.log('🔍🔍 测试路由被调用，返回包含recommendedActions的响应');
  const testResponse = {
    success: false,
    message: '测试错误信息',
    error: 'test_error',
    details: {
      recognitionAttempts: [],
      totalAttempts: 0,
      successAttempts: 0,
      emptyResults: 0,
      recommendedActions: [
        '测试建议1: 这是一个测试建议',
        '测试建议2: 确保recommendedActions字段能正确传递',
        '测试建议3: 包含多个建议项'
      ],
      detectedErrorCodes: [3307, 3302],
      audioInfo: { isWav: true, sampleRate: 16000 },
      formatAnalysis: {
        isWavFormat: true,
        originalSampleRate: 16000,
        recommendedSampleRate: '16000Hz',
        hasFormatWarning: false
      },
      specificTroubleshooting: {
        hasQualityIssues: true,
        hasParameterIssues: true
      }
    }
  };
  return res.status(400).json(testResponse);
});

// 定义transcribeAudio函数作为独立函数
const transcribeAudio = async (req, res) => {
    try {
        // 1. 检查文件是否上传
        if (!req.file) {
            console.error('❌❌ 未接收到音频文件，req.file为null或undefined');
            console.error('   请求体信息:', JSON.stringify(req.body, null, 2));
            const noFileErrors = [{ type: 'NoFileError', message: '未接收到音频文件' }];
            const noFileRecommendations = generateAudioRecommendations(noFileErrors);
            return res.status(400).json({
                success: false,
                message: '未上传音频文件或文件格式错误',
                error: 'no_file_provided',
                details: {
                    requestBody: req.body || {},
                    note: '请确保使用FormData格式上传名为"audio"的WAV文件',
                    recommendedActions: noFileRecommendations
                }
            });
        }

        // 2. 文件验证
        const { buffer, mimetype, size } = req.file;
        
        // 检查文件类型 - 严格的WAV格式检查
        const isWavFile = mimetype.toLowerCase() === 'audio/wav' || 
                         mimetype.toLowerCase() === 'audio/x-wav' ||
                         (req.file.originalname && req.file.originalname.toLowerCase().endsWith('.wav'));
        
        // 增加对文件头的二进制检查，确保是标准RIFF WAV格式
        const hasWavHeader = buffer.length >= 12 && 
                            buffer[0] === 0x52 && buffer[1] === 0x49 && 
                            buffer[2] === 0x46 && buffer[3] === 0x46; // 'RIFF'
        
        const formatWarning = !hasWavHeader ? '文件缺少标准WAV头部标识' : 
                            !isWavFile ? '文件MIME类型与扩展名不匹配' : null;
        
        if (!isWavFile || !hasWavHeader) {
            console.warn('⚠️  检测到非WAV格式文件:', {
                mimetype,
                originalname: req.file.originalname || '未知'
            });
            // 根据具体错误类型生成更精确的建议
                const formatErrors = [{ 
                    type: 'FormatError', 
                    message: hasWavHeader ? '非WAV格式文件' : '文件缺少标准WAV头部标识', 
                    details: { mimetype, hasWavHeader } 
                }];
                
                // 生成基础建议
                const baseRecommendations = generateAudioRecommendations(formatErrors);
                
                // 添加更具体的格式转换指导
                const conversionRecommendations = [
                    '请使用专业音频转换工具创建标准WAV文件:',
                    '- Audacity: 免费开源，导出时选择WAV格式，设置16kHz采样率，16bit位深度，单声道',
                    '- FFmpeg: 命令行工具，可使用命令: ffmpeg -i 输入文件 -acodec pcm_s16le -ar 16000 -ac 1 输出文件.wav',
                    '- Windows录音机: 保存时选择"WAV(无损)"格式',
                    '- macOS QuickTime: 导出时选择"音频到WAV"',
                    '请不要简单地更改文件扩展名，必须使用音频转换工具重新编码'
                ];
                
                const formatRecommendations = [...conversionRecommendations, ...baseRecommendations];
            return res.status(400).json({
                success: false,
                message: '请上传WAV格式的音频文件',
                error: 'unsupported_format',
                details: {
                    mimetype,
                originalname: req.file.originalname || '未知',
                hasWavHeader: hasWavHeader,
                formatWarning: formatWarning,
                note: '请确保上传的是标准WAV格式文件(16kHz, 单声道, 16bit PCM)',
                recommendedActions: formatRecommendations
                }
            });
        }

        // 检查文件大小 (MB)
        const fileSizeMB = size / (1024 * 1024);
        if (fileSizeMB > AUDIO_CONFIG.MAX_SIZE_MB) {
            const sizeErrors = [{ type: 'SizeError', message: '文件大小超出限制' }];
            const sizeRecommendations = generateAudioRecommendations(sizeErrors);
            return res.status(400).json({
                success: false,
                message: `文件大小超过限制，请上传小于${AUDIO_CONFIG.MAX_SIZE_MB}MB的音频文件`,
                error: 'file_too_large',
                details: { 
                    size: fileSizeMB.toFixed(2) + 'MB', 
                    maxSize: AUDIO_CONFIG.MAX_SIZE_MB + 'MB',
                    recommendedActions: sizeRecommendations
                }
            });
        }

        // 3. 验证百度AI凭证是否配置完整
        if (!APP_ID || !API_KEY || !SECRET_KEY) {
            const credentialErrors = [{ type: 'CredentialError', message: '百度AI凭证未完全配置' }];
            const credentialRecommendations = generateAudioRecommendations(credentialErrors);
            return res.status(500).json({
                success: false,
                message: '服务器配置错误，百度AI凭证未完全配置',
                error: 'credentials_missing',
                details: {
                    recommendedActions: credentialRecommendations
                }
            });
        }

        console.log(`📁📁 开始处理音频文件: ${mimetype}, 大小: ${(size/1024).toFixed(2)}KB`);

        // 4. 音频数据基本验证
        if (!buffer || buffer.length === 0) {
            console.error('❌❌ 音频数据为空或无效');
            const dataErrors = [{ type: 'DataError', message: '音频数据为空或无效' }];
            const dataRecommendations = generateAudioRecommendations(dataErrors);
            return res.status(400).json({
                success: false,
                message: '上传的音频文件数据无效',
                error: 'invalid_audio_data',
                details: {
                    recommendedActions: dataRecommendations
                }
            });
        }
        
        // 5. 使用工具函数分析音频格式
        const audioInfo = getAudioInfo(buffer);
        console.log(`🔍🔍 音频文件信息:`, JSON.stringify(audioInfo, null, 2));
        
        // 准备音频用于百度AI处理
        const prepareResult = prepareAudioForBaiDuAI(buffer);
        console.log(`📋📋 音频准备结果: ${prepareResult.message}`);
        
        // 如果音频格式有严重问题，直接返回错误而不是继续尝试
            if (!prepareResult.success && !hasWavHeader) {
                console.error(`❌❌ 音频格式严重错误: ${prepareResult.message}`);
                const formatErrors = [{ type: 'FormatError', message: '音频格式不符合要求', errorCode: 3302 }];
                const formatRecommendations = generateAudioRecommendations(formatErrors);
                return res.status(400).json({
                    success: false,
                    message: '音频格式错误，请使用标准WAV格式',
                    error: 'audio_format_error',
                    details: {
                        audioInfo: audioInfo,
                        formatWarning: '文件缺少标准WAV头部标识，请确保使用正确的WAV格式',
                        recommendedActions: formatRecommendations
                    }
                });
            } else if (!prepareResult.success) {
                console.warn(`⚠️  ${prepareResult.message}`);
                // 格式有轻微问题但有WAV头部，继续尝试识别但提供警告信息
            }
        
        console.log(`🔍🔍 正在调用百度AI语音识别服务... 音频长度: ${(size/1024).toFixed(2)}KB`);
        
        // 获取最佳识别参数
        const bestParams = getBestRecognitionParams(audioInfo);
        
        // 尝试百度AI支持的采样率配置
        // 注意：百度AI只正式支持8000Hz和16000Hz
        // 我们严格只尝试这两个采样率，避免无效的采样率尝试
        const sampleRates = [16000, 8000]; // 按优先级排序，16kHz优先
        
        // 记录音频参数信息，便于调试
        console.log(`🔍🔍 准备尝试的采样率: ${sampleRates.join(', ')}Hz`);
        console.log(`🔍🔍 检测到的音频信息: 采样率=${audioInfo.sampleRate}Hz, 通道数=${audioInfo.channels}, 是WAV=${audioInfo.isWav}`);
        console.log(`🔍🔍 音频准备状态: ${prepareResult.success ? '✅ 通过' : '❌❌ 警告'}`);
        if (!prepareResult.success) {
            console.warn(`⚠️  音频准备警告: ${prepareResult.message}`);
        }
        let finalResult = null;
        let recognitionAttempts = [];
        
        // 尝试不同的采样率
        for (const rate of sampleRates) {
            try {
                console.log(`🔄🔄 尝试采样率: ${rate}Hz`);
                
                // 确保使用正确的参数配置
                const options = {
                    dev_pid: AUDIO_CONFIG.DEV_PID, // 普通话模型
                    cuid: AUDIO_CONFIG.CUID,
                    lan: AUDIO_CONFIG.LAN, // 中文
                    channel: AUDIO_CONFIG.CHANNEL, // 单声道
                    token: undefined // SDK自动管理token
                };
                
                // 记录当前尝试的完整配置
                console.log(`🔄🔄 配置详情: 格式=${AUDIO_CONFIG.FORMAT}, 采样率=${rate}Hz, 模型=${AUDIO_CONFIG.DEV_PID}`);
                
                // 输出当前尝试的采样率信息
                console.log(`   尝试采样率: ${rate}Hz, 音频大小: ${(buffer.length/1024).toFixed(2)}KB`);
                
                const startTime = Date.now();
                const result = await client.recognize(buffer, AUDIO_CONFIG.FORMAT, rate, options);
                const duration = Date.now() - startTime;
                
                console.log(`   采样率 ${rate}Hz 处理耗时: ${duration}ms, 结果:`, result);
                
                // 增强错误码处理和记录
                const attemptResult = {
                    rate,
                    duration,
                    success: result.err_no === 0,
                    result,
                    errorCode: result.err_no,
                    errorMessage: result.err_msg
                };
                
                recognitionAttempts.push(attemptResult);
                
                // 如果识别成功且有有效内容，直接返回
                if (result.err_no === 0 && result.result && result.result.length > 0) {
                    const recognizedText = result.result[0].trim();
                    if (recognizedText) {
                        console.log(`✅ 采样率 ${rate}Hz 识别成功: "${recognizedText}"`);
                        finalResult = result;
                        break;
                    }
                } else if (result.err_no === 3307) {
                    // 音频质量问题，尝试提供更详细的日志
                    console.warn(`⚠️  采样率 ${rate}Hz 音频质量问题: ${result.err_msg}`);
                }
            } catch (err) {
                console.log(`   采样率 ${rate}Hz 尝试失败:`, err.message);
                recognitionAttempts.push({
                    rate,
                    success: false,
                    error: err.message || 'Unknown error',
                    errorCode: 'exception',
                    errorMessage: err.message || 'Unknown error'
                });
            }
        }
        
        console.log('📊📊 识别尝试统计:', JSON.stringify(recognitionAttempts, null, 2));

        // 5. 处理识别结果
        if (finalResult && finalResult.err_no === 0 && finalResult.result && finalResult.result.length > 0) {
            const recognizedText = finalResult.result[0].trim();
            
            console.log('✅ 语音识别成功:', recognizedText);
            return res.json({
                success: true,
                message: '语音识别成功',
                data: {
                    text: recognizedText,
                    details: {
                        bestSampleRate: recognitionAttempts.find(attempt => attempt.success)?.rate || null,
                        recognitionAttempts: recognitionAttempts.length
                    }
                }
            });
        } else {
            // 详细日志记录识别尝试结果
            console.log('🔍🔍 识别尝试详情:', JSON.stringify(recognitionAttempts, null, 2));
            
            // 分析识别失败的原因
            const successAttempts = recognitionAttempts.filter(attempt => attempt.success);
            const emptyResults = successAttempts.filter(attempt => 
                !attempt.result.result || 
                attempt.result.result.length === 0 || 
                (attempt.result.result[0] && attempt.result.result[0].trim() === '')
            );
            
            // 收集所有错误码
            const errorCodes = recognitionAttempts
                .filter(attempt => !attempt.success && attempt.result && attempt.result.err_no)
                .map(attempt => attempt.result.err_no);
            
            console.log(`🔍🔍 错误码统计: ${errorCodes.join(', ')}`);
            
            // 分析错误类型，提供更精准的错误信息
            let errorMessage = '语音识别失败';
            
            // 生成音频推荐建议
            console.log('🔍🔍 正在生成音频推荐建议...');
            const recommendations = generateAudioRecommendations(recognitionAttempts);
            console.log('🔍🔍 生成的建议:', recommendations);
            
            // 检查recommendations是否为空数组，如果为空则使用默认建议
            const defaultRecommendations = [
              '请使用标准WAV格式文件(16kHz, 单声道, 16bit PCM编码)',
              '确保录音环境安静，避免背景噪音',
              '说话清晰且语速适中',
              '确保音频文件大小不超过10MB',
              '确保音频时长不超过60秒',
              '文件虽然扩展名是.wav，但缺少标准RIFF WAV头部结构',
              '请使用专业音频软件重新保存，不要直接更改文件扩展名'
            ];
            
            const baseRecommendations = (recommendations && recommendations.length > 0) ? recommendations : defaultRecommendations;
            console.log('🔍🔍 基础建议:', baseRecommendations);
            
            // 检查是否存在参数错误 (错误码3302)
            const hasParameterError = errorCodes.includes(3302);
            // 检查是否存在音频质量错误 (错误码3307)
            const hasAudioQualityError = errorCodes.includes(3307);
            
            // 根据不同的错误情况设置错误信息和具体建议
            let specificRecommendations = [];
            
            if (successAttempts.length > 0 && emptyResults.length > 0) {
                errorMessage = '未检测到有效语音内容，请确保录音清晰且音量适中';
                specificRecommendations = [
                    '确保在安静环境中录音',
                    '调整录音音量至合适水平',
                    '尝试使用标准的WAV格式(16kHz采样率)'
                ];
            } else if (hasParameterError) {
                errorMessage = '音频格式参数不符合百度AI服务要求，请检查音频参数';
                specificRecommendations = [
                    '请使用标准WAV格式文件',
                    '确保音频采样率为16kHz或8kHz',
                    '确保音频为单声道(1channel)'
                ];
            } else if (hasAudioQualityError) {
                // 增强的音频质量错误处理
                errorMessage = '音频质量不符合识别要求，请重新录制';
                specificRecommendations = [
                    '在安静环境中重新录制',
                    '确保说话清晰且语速适中',
                    '避免背景噪音干扰',
                    '使用专业音频录制软件确保WAV格式正确性',
                    '检查麦克风设置，确保音量适中',
                    '如果使用手机录音，请尽量靠近麦克风且避免移动'
                ];
                
                // 如果检测到非标准WAV格式，增加格式相关的建议
                if (!audioInfo.isWav) {
                    specificRecommendations.push('使用标准音频转换工具将音频转换为正确的WAV格式');
                    specificRecommendations.push('请使用16kHz采样率、单声道、16bit位深度的PCM编码');
                }
            } else if (successAttempts.length > 0) {
                errorMessage = '百度语音识别服务未能识别出有效内容';
                specificRecommendations = [];
            } else {
                errorMessage = '百度语音识别服务返回错误，请检查音频质量和格式';
                specificRecommendations = [
                    '确保上传的是标准WAV音频文件(16kHz, 单声道)',
                    '尝试重新录制清晰的音频',
                    '确保录音环境安静，避免背景噪音',
                    '检查音频文件是否有正确的音频数据'
                ];
            }
            
            // 合并具体建议和基础建议
            const finalRecommendations = [...specificRecommendations, ...baseRecommendations];
            console.log('🔍🔍 最终建议:', finalRecommendations);
            
            // 创建完整的错误详情对象
            const errorDetails = {
                recognitionAttempts,
                totalAttempts: recognitionAttempts.length,
                successAttempts: successAttempts.length,
                emptyResults: emptyResults.length,
                recommendedActions: finalRecommendations, // 确保此字段存在且包含建议
                detectedErrorCodes: [...new Set(errorCodes)],
                audioInfo: audioInfo,
                formatAnalysis: {
                    isWavFormat: audioInfo.isWav,
                    originalSampleRate: audioInfo.sampleRate,
                    recommendedSampleRate: '16000Hz',
                    hasFormatWarning: !!audioInfo.formatWarning
                },
                specificTroubleshooting: {
                    hasQualityIssues: hasAudioQualityError,
                    hasParameterIssues: hasParameterError
                }
            };
            
            // 调试信息
            console.log('🔍🔍 errorDetails对象完整结构:', JSON.stringify(errorDetails, null, 2));
            console.log('🔍🔍 recommendedActions字段是否存在:', 'recommendedActions' in errorDetails);
            console.log('🔍🔍 recommendedActions内容:', errorDetails.recommendedActions);
            
            console.error('❌❌ 语音识别失败:', errorMessage, errorDetails);
            return res.status(400).json({
                success: false,
                message: errorMessage,
                error: 'asr_recognition_failed',
                details: errorDetails
            });
        }

    } catch (error) {
        // 6. 捕获并处理异常
        // 详细的错误日志，便于调试
        console.error('💥💥 语音识别处理错误:', error);
        if (error.stack) {
            console.error('   错误堆栈:', error.stack.split('\n')[0]);
        }
            
        // 为不同错误类型生成推荐操作
        const errors = [{ type: error.name || 'UnknownError', message: error.message, code: error.code }];
        const recommendations = generateAudioRecommendations(errors);
        
        // 检查是否为凭证错误
        if (error.message && (error.message.includes('invalid credentials') || error.message.includes('认证失败'))) {
            console.error('❌❌ 百度AI凭证验证失败，请检查环境变量配置');
            return res.status(500).json({
                success: false,
                message: '百度AI服务认证失败，请联系管理员',
                error: 'credentials_error',
                details: {
                    note: '系统配置问题，请联系技术支持',
                    recommendedActions: recommendations
                }
            });
        }
        
        // 根据错误类型返回不同的错误信息
        if (error.code === 'ECONNREFUSED' || error.code === 'ETIMEDOUT') {
            return res.status(503).json({
                success: false,
                message: '百度AI服务暂时不可用，请稍后重试',
                error: 'service_unavailable',
                details: {
                    errorCode: error.code,
                    note: '网络连接问题，请检查网络连接',
                    recommendedActions: recommendations
                }
            });
        }
        
        return res.status(500).json({
            success: false,
            message: '服务器处理音频转录时发生错误',
            error: 'server_error',
            details: {
                errorMessage: error.message,
                errorType: error.name || 'UnknownError',
                note: '请稍后重试，如问题持续请联系技术支持',
                recommendedActions: recommendations
            }
        });
    }
};

// 音频转录接口 - 使用独立函数
router.post('/transcribe', transcribeAudio);

// RAG问答功能
const answerWithRAG = async (req, res) => {
    const { question } = req.body;
    if (!question) {
        return res.status(400).json({ msg: 'Question is required.' });
    }

    try {
        // 检查聊天模型是否初始化成功
        if (!chatModel) {
            throw new Error('百度千帆聊天模型未初始化，请检查环境变量配置');
        }

        // 1. [进阶] 定义遵循大模型上下文协议 (MCP) 的Prompt模板
        const promptTemplate = PromptTemplate.fromTemplate(
            `<role>你是一个知识库问答机器人。</role>\n` +
            `<instruction>请根据下面提供的<context>信息来回答用户的<question>。如果上下文中没有相关信息，就明确说你不知道，不要编造答案。请让回答简洁明了。</instruction>\n\n` +
            `<context>\n{context}\n</context>\n\n` +
            `<question>\n{question}\n</question>\n\n` +
            `你的回答是：`
        );
        
        // 2. 从向量数据库检索相关文档
        const relevantDocs = await queryVectorStore(question);

        // 3. 定义一个函数来格式化检索到的文档
        const formatDocs = (docs) => {
            return docs.map((doc, i) => `--- 文档 ${i+1} ---\n${doc.pageContent}`).join("\n\n");
        };

        // 4. 不使用LCEL链，直接调用模型
        // 填充prompt模板
        const filledPrompt = await promptTemplate.format({
            context: formatDocs(relevantDocs),
            question: question
        });
        
        // 直接调用模型
        const result = await chatModel.invoke(filledPrompt);
        
        // 手动解析结果
        let answer;
        if (typeof result === 'string') {
            answer = result;
        } else if (result.content) {
            answer = result.content;
        } else {
            answer = JSON.stringify(result);
        }
        
        res.json({ answer });

    } catch (error) {
        console.error('RAG Chain execution error:', error);
        res.status(500).json({
            error: 'Error answering question with RAG.',
            details: error.message
        });
    }
};

// RAG问答路由
router.post('/rag-qa', answerWithRAG);

// 导出路由器和函数
module.exports = {
  router,
  transcribeAudio,
  answerWithRAG
};