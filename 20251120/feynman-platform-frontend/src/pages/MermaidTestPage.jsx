import { useState } from 'react';
import MermaidRenderer from '../components/MermaidRenderer';

function MermaidTestPage() {
  const [mermaidCode, setMermaidCode] = useState(`graph TD
    A[开始] --> B{条件判断}
    B -->|是| C[执行操作A]
    B -->|否| D[执行操作B]
    C --> E[结束]
    D --> E
  `);

  const handleCodeChange = (e) => {
    setMermaidCode(e.target.value);
  };

  return (
    <div style={{ padding: '20px', maxWidth: '1200px', margin: '0 auto' }}>
      <h1>Mermaid流程图测试</h1>
      <div style={{ display: 'flex', flexDirection: 'row', gap: '20px', marginTop: '20px' }}>
        <div style={{ flex: 1 }}>
          <h2>编辑代码</h2>
          <textarea
            value={mermaidCode}
            onChange={handleCodeChange}
            style={{ 
              width: '100%', 
              height: '400px', 
              padding: '10px', 
              fontSize: '14px', 
              fontFamily: 'monospace',
              border: '1px solid #ccc',
              borderRadius: '4px'
            }}
          />
        </div>
        <div style={{ flex: 1 }}>
          <h2>渲染结果</h2>
          <MermaidRenderer code={mermaidCode} id="test-diagram" />
        </div>
      </div>
    </div>
  );
}

export default MermaidTestPage;