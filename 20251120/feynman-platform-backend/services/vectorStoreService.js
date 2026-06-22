// services/vectorStoreService.js
const { MemoryVectorStore } = require("@langchain/classic/vectorstores/memory");
const { RecursiveCharacterTextSplitter } = require("@langchain/classic/text_splitter");
const fs = require('fs');
const path = require('path');

// 向量存储目录路径
const VECTOR_STORE_PATH = "./vector_store";
const VECTOR_STORE_FILE = path.join(VECTOR_STORE_PATH, "vector_store.json");

// 引入智谱AI的嵌入模型
const { ZhipuAIEmbeddings } = require("@langchain/community/embeddings/zhipuai");

// 创建嵌入模型实例，从环境变量读取API Key
let embeddings;
try {
    embeddings = new ZhipuAIEmbeddings({
        apiKey: process.env.ZHIPU_API_KEY, // 这里会自动读取.env里的ZHIPU_API_KEY
    });
    console.log("使用智谱AI嵌入模型");
} catch (error) {
    console.error("智谱AI嵌入模型初始化失败:", error.message);
    throw error;
}

// 文本分割器
const textSplitter = new RecursiveCharacterTextSplitter({
    chunkSize: 500,  // 每个文本块的最大长度
    chunkOverlap: 50, // 块之间的重叠长度，保证语义连续性
});

// 全局向量存储实例
let vectorStore = null;

// 全局文档列表 - 用于跟踪所有文档
let allDocuments = [];

/**
 * 初始化向量存储
 */
const initVectorStore = async () => {
    if (!vectorStore) {
        // 如果allDocuments已经有数据（比如删除操作后过滤过的文档），直接使用
        if (allDocuments.length > 0) {
            console.log("正在使用当前文档列表创建向量库...");
        } else {
            // 检查是否存在向量库文件
            if (fs.existsSync(VECTOR_STORE_FILE)) {
                // 加载已存在的向量库
                console.log("正在加载已存在的向量库...");
                try {
                    const data = JSON.parse(fs.readFileSync(VECTOR_STORE_FILE, 'utf8'));
                    
                    // 验证并清理文档数据
                    allDocuments = (data.documents || []).filter(doc => 
                        doc !== null && 
                        typeof doc === 'object' && 
                        'pageContent' in doc
                    );
                    
                    console.log(`加载了 ${allDocuments.length} 个文档`);
                } catch (error) {
                    console.error("加载向量库失败，将创建空的向量库:", error);
                    allDocuments = [];
                }
            } else {
                console.log("正在创建新的向量库...");
                allDocuments = [];
            }
        }
        
        // 创建向量存储
        vectorStore = await MemoryVectorStore.fromDocuments(allDocuments, embeddings);
        
        // 创建vector_store文件夹（如果不存在）
        if (!fs.existsSync(VECTOR_STORE_PATH)) {
            fs.mkdirSync(VECTOR_STORE_PATH, { recursive: true });
        }
        
        console.log("向量库初始化成功！");
    }
    return vectorStore;
};

/**
 * 保存向量存储到文件系统
 */
const saveVectorStore = async () => {
    try {
        console.log(`保存向量库: 共 ${allDocuments.length} 个文档`);
        
        // 保存到文件
        fs.writeFileSync(VECTOR_STORE_FILE, JSON.stringify({
            documents: allDocuments,
            timestamp: new Date().toISOString()
        }, null, 2));
        console.log("向量库已成功保存到文件系统");
    } catch (error) {
        console.error("保存向量库失败:", error);
        // 输出完整错误堆栈以便调试
        console.error(error.stack);
    }
};

/**
 * 将单个知识点的内容添加到向量数据库中
 * @param {object} knowledgePoint - 包含 _id 和 content 的知识点对象
 */
exports.addKnowledgePointToStore = async (knowledgePoint) => {
    try {
        console.log(`正在为知识点 ${knowledgePoint._id} 创建向量...`);

        // 1. 验证输入
        if (!knowledgePoint || !knowledgePoint._id || !knowledgePoint.content) {
            throw new Error('知识点数据不完整');
        }

        // 2. 分割文本
        console.log(`原始内容长度: ${knowledgePoint.content.length} 字符`);
        const newDocs = await textSplitter.createDocuments(
            [knowledgePoint.content], // 接收一个字符串数组
            [{ knowledgePointId: knowledgePoint._id.toString() }] // 为每个文档块添加元数据
        );

        console.log(`知识点被分割成 ${newDocs.length} 个文本块。`);
        
        // 3. 获取或初始化向量存储
        const store = await initVectorStore();
        
        // 4. 将新文档添加到向量存储
        await store.addDocuments(newDocs);
        console.log(`已将 ${newDocs.length} 个文本块添加到向量库`);
        
        // 5. 更新全局文档列表
        allDocuments = [...allDocuments, ...newDocs];
        
        // 6. 保存向量库到文件系统
        await saveVectorStore();
        
        console.log(`知识点 ${knowledgePoint._id} 的向量已成功保存。`);

    } catch (error) {
        console.error('添加到向量库失败:', error);
        // 可以在这里添加更详细的错误信息
        console.error('错误详情:', error.stack);
    }
};

/**
 * 从向量存储中查询相关文档
 * @param {string} query - 查询文本
 * @param {number} k - 返回的文档数量
 * @returns {Promise<Array>} - 相关文档列表
 */
exports.similaritySearch = async (query, k = 4) => {
    try {
        const store = await initVectorStore();
        return await store.similaritySearch(query, k);
    } catch (error) {
        console.error('向量搜索失败:', error);
        return [];
    }
};

/**
 * 从向量数据库中检索与问题相关的文档
 * @param {string} query - 用户的问题
 * @returns {Promise<Document[]>} - 返回相关文档片段的数组
 */
exports.queryVectorStore = async (query) => {
    try {
        // 1. 初始化向量数据库
        const vectorStore = await initVectorStore();

        // 2. 使用相似度搜索获取相关文档
        // 这里保持与现有实现的兼容性，使用similaritySearch方法
        const relevantDocs = await vectorStore.similaritySearch(query, 4);
        
        console.log(`为问题 "${query}" 检索到 ${relevantDocs.length} 个相关文档。`);
        return relevantDocs;

    } catch (error) {
        console.error('从向量库检索失败:', error);
        // 如果向量库不存在，可以返回空数组或特定错误
        if (error.message.includes('No such file or directory')) {
            return [];
        }
        throw error;
    }
};

/**
 * 从向量存储中删除指定知识点的所有文档块
 * @param {string} knowledgePointId - 知识点ID
 */
exports.deleteKnowledgePointFromStore = async (knowledgePointId) => {
    try {
        console.log(`正在从向量库中删除知识点 ${knowledgePointId} 的所有文档块...`);

        // 1. 过滤掉要删除的知识点的所有文档块
        const initialCount = allDocuments.length;
        allDocuments = allDocuments.filter(doc => 
            doc.metadata && doc.metadata.knowledgePointId !== knowledgePointId.toString()
        );
        const deletedCount = initialCount - allDocuments.length;
        
        console.log(`删除了 ${deletedCount} 个与知识点 ${knowledgePointId} 相关的文档块`);
        
        // 2. 重置向量存储，确保使用过滤后的文档重新创建
        vectorStore = null;
        
        // 3. 重新创建向量存储
        await initVectorStore();
        
        // 4. 保存更新后的向量库到文件系统
        await saveVectorStore();
        
        console.log(`知识点 ${knowledgePointId} 已成功从向量库中删除。`);

    } catch (error) {
        console.error('从向量库删除失败:', error);
        // 可以在这里添加更详细的错误信息
        console.error('错误详情:', error.stack);
    }
};