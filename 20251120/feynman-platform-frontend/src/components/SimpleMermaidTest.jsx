import React from 'react';
import MermaidRenderer from './MermaidRenderer';

const SimpleMermaidTest = () => {
  // 不同类型的Mermaid图表测试用例
  const testCases = [
    {
      id: 'basic-flowchart',
      title: '基础流程图',
      code: `graph TD
        A[开始] --> B{条件判断}
        B -->|是| C[执行操作1]
        B -->|否| D[执行操作2]
        C --> E[结束]
        D --> E`
    },
    {
      id: 'flowchart-syntax',
      title: 'Flowchart语法',
      code: `flowchart TD
        A[开始] --> B[处理]
        B --> C[结束]`
    },
    {
      id: 'sequence-diagram',
      title: '时序图',
      code: `sequenceDiagram
        Alice->>Bob: Hello Bob, how are you?
        Bob-->>Alice: I am good, thank you!`
    },
    {
      id: 'minimal-graph',
      title: '最小连接图',
      code: `graph TD
        A --> B`
    }
  ];

  return (
    <div style={{ 
      padding: '20px', 
      maxWidth: '1200px', 
      margin: '0 auto',
      fontFamily: 'Arial, sans-serif'
    }}>
      <h1 style={{ textAlign: 'center', marginBottom: '30px' }}>Mermaid渲染器测试</h1>
      
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '30px' }}>
        {testCases.map((testCase) => (
          <div key={testCase.id} style={{ 
            border: '1px solid #e0e0e0', 
            borderRadius: '8px', 
            padding: '20px',
            backgroundColor: '#f9f9f9'
          }}>
            <h3 style={{ marginBottom: '15px', color: '#333' }}>{testCase.title}</h3>
            <div style={{ marginBottom: '20px' }}>
              <pre style={{ 
                backgroundColor: '#fff', 
                padding: '10px', 
                borderRadius: '4px',
                border: '1px solid #ddd',
                overflowX: 'auto'
              }}>
                {testCase.code}
              </pre>
            </div>
            <div>
              <h4 style={{ marginBottom: '10px', color: '#555' }}>渲染结果:</h4>
              <MermaidRenderer code={testCase.code} id={testCase.id} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default SimpleMermaidTest;