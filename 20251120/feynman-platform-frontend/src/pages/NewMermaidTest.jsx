import React, { useState } from 'react';
import MermaidRenderer from '../components/MermaidRenderer';

function NewMermaidTest() {
  // 直接使用标准的Mermaid条件箭头语法
  const [mermaidCode, setMermaidCode] = useState(`graph TD
    A[开始] -->|是| B[处理1]
    A -->|否| C[处理2]
    B -->|成功| D[结果1]
    B -->|失败| E[结果2]
    C --> F[结果3]
    D --> G[结束]
    E --> G
    F --> G
  `);

  const handleCodeChange = (e) => {
    setMermaidCode(e.target.value);
  };

  return (
    <div style={{ padding: '20px', maxWidth: '1000px', margin: '0 auto' }}>
      <h1>全新Mermaid流程图测试</h1>
      <p>测试条件箭头语法: A -->|是| B</p>
      
      <div style={{ marginBottom: '20px' }}>
        <textarea
          value={mermaidCode}
          onChange={handleCodeChange}
          style={{ 
            width: '100%', 
            height: '300px', 
            padding: '10px', 
            fontSize: '14px', 
            fontFamily: 'monospace',
            border: '1px solid #ccc',
            borderRadius: '4px'
          }}
        />
      </div>
      
      <div style={{ marginTop: '20px' }}>
        <h2>渲染结果</h2>
        <MermaidRenderer code={mermaidCode} id="new-test-diagram" />
      </div>
    </div>
  );
}

export default NewMermaidTest;