import React from 'react';
import MermaidRenderer from './MermaidRenderer';

const MinimalMermaidTest = () => {
  // 使用最简单的条件箭头语法
  const mermaidCode = `graph TD
    A[开始] -->|是| B[通过]
    A -->|否| C[失败]
    B --> D[结束]
    C --> D
  `;

  return (
    <div style={{ padding: '20px' }}>
      <h2>极简Mermaid条件箭头测试</h2>
      <pre>{mermaidCode}</pre>
      <div style={{ marginTop: '20px' }}>
        <MermaidRenderer code={mermaidCode} id="minimal-test" />
      </div>
    </div>
  );
};

export default MinimalMermaidTest;