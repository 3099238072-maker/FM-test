// 测试Mermaid条件箭头语法处理逻辑
function testConditionalArrowHandling() {
  console.log('测试Mermaid条件箭头语法处理逻辑...');
  
  // 模拟MermaidRenderer中的条件箭头处理逻辑
  function processMermaidCode(rawCode) {
    console.log('输入代码:', rawCode);
    
    // 修复箭头格式
    rawCode = rawCode.replace(/→/g, '-->');
    
    // 识别并保留|条件文本|格式的箭头语法
    const conditionalArrowPattern = /--\|([^|]*)\|\s*-->/g;
    const conditionalArrows = [];
    
    // 暂时保存条件箭头
    rawCode = rawCode.replace(conditionalArrowPattern, (match, condition) => {
      const id = `__CONDITIONAL_ARROW_${conditionalArrows.length}__`;
      conditionalArrows.push({ id, condition });
      return `--${id}-->`;
    });
    
    console.log('临时替换条件箭头后:', rawCode);
    
    // 移除可能导致问题的多余连字符（但不影响条件箭头）
    rawCode = rawCode.replace(/(?<!-)-{4,}(?!-)/g, '--');
    
    console.log('清理多余连字符后:', rawCode);
    
    // 恢复条件箭头
    conditionalArrows.forEach(({ id, condition }) => {
      rawCode = rawCode.replace(new RegExp(`--${id}-->`, 'g'), `--|${condition}|-->`);
    });
    
    console.log('恢复条件箭头后:', rawCode);
    return rawCode;
  }
  
  // 测试用例
  const testCases = [
    {
      name: '基本条件箭头',
      code: `graph TD
        A[开始] -->|是| B[处理1]
        A -->|否| C[处理2]
        B --> D[结束]
        C --> D`
    },
    {
      name: '多个条件箭头',
      code: `graph TD
        A[开始] --> B{条件1}
        B -->|满足| C{条件2}
        B -->|不满足| D[结果1]
        C -->|满足| E[结果2]
        C -->|不满足| F[结果3]
        D --> G[结束]
        E --> G
        F --> G`
    },
    {
      name: '中文条件箭头',
      code: `graph TD
        A[开始] -->|通过| B[继续]
        A -->|不通过| C[重试]
        B --> D[结束]
        C --> A`
    },
    {
      name: '混合箭头类型',
      code: `graph TD
        A --> B
        B -->|是| C
        C --> D
        D -->|完成| E
        E --> F`
    }
  ];
  
  // 执行测试
  testCases.forEach((testCase, index) => {
    console.log(`\n===== 测试用例 ${index + 1}: ${testCase.name} =====`);
    const result = processMermaidCode(testCase.code);
    console.log('测试结果:', result);
  });
}

// 执行测试
testConditionalArrowHandling();
console.log('\n所有测试完成!');