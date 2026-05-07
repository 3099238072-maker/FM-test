// Mermaid语法测试脚本 - 用于验证条件箭头语法修复

// 测试条件箭头语法
const testCases = [
  {
    name: '基本条件箭头',
    code: `graph TD
      A[开始] -->|是| B[处理]
      A -->|否| C[结束]`
  },
  {
    name: '多个条件箭头',
    code: `graph TD
      A[开始] -->|是| B[处理1]
      A -->|否| C[处理2]
      B -->|成功| D[结果1]
      B -->|失败| E[结果2]
      C -->|完成| F[结果3]
      D --> G[结束]
      E --> G
      F --> G`
  },
  {
    name: '带空格的条件箭头',
    code: `graph TD
      A[开始] -- > |是| B[处理]
      A -- > |否| C[结束]`
  },
  {
    name: '中文条件文本',
    code: `graph TD
      A[开始] -->|测试条件| B[处理]
      A -->|另一个条件| C[结束]`
  }
];

// 模拟MermaidRenderer的关键预处理逻辑
function preprocessMermaidCode(rawCode) {
  // 1. 处理所有可能的转义字符
  let processedCode = rawCode.replace(/\\n/g, '\n');
  processedCode = processedCode.replace(/\\r/g, '');
  processedCode = processedCode.replace(/\\t/g, '  ');
  
  // 2. 修复箭头格式
  processedCode = processedCode.replace(/→/g, '-->');
  processedCode = processedCode.replace(/→/g, '-->');
  
  // 3. 移除多余的连字符 - 注释掉此逻辑以避免破坏带条件文本的箭头语法
  // processedCode = processedCode.replace(/(?<!-)-{3,}(?!-)/g, '--');
  
  // 4. 清理可能的HTML实体
  processedCode = processedCode.replace(/&lt;/g, '<').replace(/&gt;/g, '>');
  
  // 5. 移除行末的多余空格
  processedCode = processedCode.replace(/[ \t]+$/gm, '');
  
  // 6. 修复条件箭头语法 - 注释掉此逻辑以避免破坏箭头
  // processedCode = processedCode.replace(/--\s*\|(.*?)\|\s*--/g, '--|$1|-->');
  
  return processedCode;
}

// 运行测试
console.log('Mermaid语法测试开始\n');

testCases.forEach((testCase, index) => {
  console.log(`测试 ${index + 1}: ${testCase.name}`);
  console.log('原始代码:', JSON.stringify(testCase.code));
  const processedCode = preprocessMermaidCode(testCase.code);
  console.log('处理后代码:', JSON.stringify(processedCode));
  console.log('条件箭头检查:', processedCode.includes('--|') ? '✅ 条件箭头语法保留' : '❌ 条件箭头语法丢失');
  console.log('箭头检查:', processedCode.includes('-->') ? '✅ 箭头语法保留' : '❌ 箭头语法丢失');
  console.log('');
});

console.log('测试完成!')