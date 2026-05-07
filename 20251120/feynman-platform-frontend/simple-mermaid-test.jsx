// 简单的Mermaid测试组件
import React from 'react';
import MermaidRenderer from './src/components/MermaidRenderer';

// 测试条件箭头语法
const testCode = `graph TD
    A[开始] -->|是| B[处理]
    A -->|否| C[结束]
    B -->|成功| D[结果1]
    B -->|失败| E[结果2]
    C --> D
    E --> D`;

function SimpleMermaidTest() {
  return (
    <div style={{ padding: '20px' }}>
      <h1>简单Mermaid测试</h1>
      <p>测试条件箭头语法: A -->|是| B</p>
      <MermaidRenderer code={testCode} id="simple-test" />
    </div>
  );
}

export default SimpleMermaidTest;