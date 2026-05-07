// Mermaid条件箭头语法测试脚本
const mermaid = require('mermaid');

// 配置Mermaid
mermaid.initialize({
  startOnLoad: false,
  securityLevel: 'antiscript',
  logLevel: 3,
  theme: 'default',
  flowchart: {
    useMaxWidth: false,
    htmlLabels: true,
    curve: 'linear'
  }
});

// 测试条件箭头语法
async function testConditionalArrows() {
  console.log('开始测试Mermaid条件箭头语法...');
  
  const testCode = `graph TD
    A[开始] --> B{条件判断}
    B -->|是| C[执行操作A]
    B -->|否| D[执行操作B]
    C --> E[结束]
    D --> E
  `;
  
  try {
    const result = await mermaid.render('test-diagram', testCode);
    console.log('✅ 条件箭头语法测试成功！');
    console.log('渲染结果:', result.svg.substring(0, 100) + '...');
    return true;
  } catch (error) {
    console.error('❌ 条件箭头语法测试失败:', error.message);
    return false;
  }
}

// 运行测试
testConditionalArrows()
  .then(success => {
    process.exit(success ? 0 : 1);
  })
  .catch(error => {
    console.error('测试过程中出现错误:', error);
    process.exit(1);
  });