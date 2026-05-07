import React, { useState, useEffect, useRef } from 'react';
import MermaidRenderer from '../components/MermaidRenderer';

const MermaidTest = () => {
  const [mermaidCode, setMermaidCode] = useState(`graph TD
    A[开始] -->|是| B[处理]
    A -->|否| C[结束]
    B -->|是| D[结果1]
    B -->|否| E[结果2]
    C --> F[完成]
    D --> F
    E --> F`);

  return (
    <div style={{ padding: '20px', maxWidth: '800px', margin: '0 auto' }}>
      <h1>Mermaid流程图测试</h1>
      <div style={{ marginBottom: '20px' }}>
        <textarea
          value={mermaidCode}
          onChange={(e) => setMermaidCode(e.target.value)}
          style={{ width: '100%', height: '200px', padding: '10px', fontSize: '14px', fontFamily: 'monospace' }}
        />
      </div>
      <div style={{ border: '1px solid #ccc', padding: '20px' }}>
        <MermaidRenderer code={mermaidCode} />
      </div>
    </div>
  );
};

export default MermaidTest;