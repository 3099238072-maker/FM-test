import React, { useEffect, useState, useRef } from 'react';

const MermaidRenderer = ({ code, id }) => {
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const containerRef = useRef(null);

  useEffect(() => {
    console.log('MermaidRenderer useEffect triggered');
    console.log('Input code type:', typeof code);
    console.log('Input code value:', code);
    
    // 确保在客户端运行
    if (typeof window === 'undefined') {
      console.log('Not in browser environment');
      setIsLoading(false);
      return;
    }

    const renderMermaidChart = async () => {
      try {
        setIsLoading(true);
        setError(null);

        // 验证和处理代码
        let rawCode = typeof code === 'string' ? code.trim() : '';
        
        console.log('Processed code length:', rawCode.length);
        console.log('Processed code content:', rawCode);
        
        if (!rawCode) {
          setError('无图表内容');
          setIsLoading(false);
          return;
        }

        // 超级极简预处理：只做最必要的清理，绝对保护代码结构
        // 1. 移除可能的引号和前后空白
        rawCode = rawCode.replace(/^["']|["']$/g, '').trim();
        
        // 2. 处理转义字符（修复富文本编辑器可能带来的问题）
        // 特别注意：富文本编辑器可能会将换行符保存为\n（双反斜杠+ n）
        // 我们需要将它们正确转换为实际的换行符
        rawCode = rawCode.replace(/\\\\n/g, '\n');  // 修复双反斜杠转义的换行符
        rawCode = rawCode.replace(/\\n/g, '\n');    // 修复单反斜杠转义的换行符
        rawCode = rawCode.replace(/\\r/g, '');      // 移除回车符
        rawCode = rawCode.replace(/\\t/g, '  ');    // 将制表符替换为空格
        
        // 3. 完全避免处理连字符和箭头语法
        // Mermaid库本身就能完美处理标准箭头语法，包括条件箭头
        // 不再进行任何可能破坏代码结构的正则替换
        // 注意：这是修复条件箭头语法的关键！
        
        // 4. 清理可能的HTML实体
        rawCode = rawCode.replace(/&lt;/g, '<').replace(/&gt;/g, '>');
        
        // 5. 移除行末的多余空格（不影响换行结构）
        rawCode = rawCode.replace(/[ \t]+$/gm, '');
        
        // 6. 完全避免处理连字符，让Mermaid库自己处理
        // Mermaid库本身就能处理标准的箭头语法，包括条件箭头
        // 不再进行任何可能破坏代码结构的正则替换
        
        // 7. 检查并修复图表定义行（如果需要）
        // 只在绝对必要时进行最小化的行处理
        if (rawCode.includes('graph') && rawCode.includes('--')) {
          const lines = rawCode.split('\n');
          const firstLine = lines[0].trim();
          
          // 只修复明显的问题：图表定义和内容在同一行且过长
          if (firstLine.startsWith('graph') && firstLine.length > 50) {
            // 尝试简单分离图表定义和第一个节点
            const graphEndIndex = firstLine.indexOf(' ') + 3; // 假设格式是graph TD
            if (graphEndIndex > 6) {
              const graphDef = firstLine.substring(0, graphEndIndex).trim();
              const content = firstLine.substring(graphEndIndex).trim();
              if (content) {
                lines[0] = graphDef;
                lines.splice(1, 0, content);
                rawCode = lines.join('\n');
              }
            }
          }
        }
        
        console.log('Cleaned code after initial pass:', rawCode);
        
        // 动态导入mermaid库
        let mermaid;
        try {
          const mermaidModule = await import('mermaid');
          mermaid = mermaidModule.default;
          console.log('Mermaid library loaded successfully');
        } catch (importError) {
          console.error('Failed to load mermaid library:', importError);
          setError('无法加载Mermaid库');
          setIsLoading(false);
          return;
        }
        
        // 配置mermaid - 修复Mermaid废弃配置
        mermaid.initialize({
          startOnLoad: false,
          securityLevel: 'antiscript', // 替代 loose
          logLevel: 3,
          theme: 'default',
          flowchart: {
            useMaxWidth: false,
            htmlLabels: true,
            curve: 'linear'
          },
          fontFamily: 'Arial, sans-serif'
        });
        
        // 生成有效的图表ID
        const graphId = `mermaid-${id || Date.now()}`.replace(/[^a-zA-Z0-9_-]/g, '-');
        console.log('Generated graphId:', graphId);
        
        // 高级代码格式检测和修复 - 针对流程图的特殊处理
        let mermaidCode;
        
        // 检查是否为流程图格式
        if (rawCode.match(/\bgraph\b.*?\bTD|LR|RL|BT\b/i)) {
          console.log('检测到流程图格式，应用特殊处理');
          
          // 分割代码为行
          let lines = rawCode.split('\n');
          
          // 确保图表定义行单独存在
          const firstLine = lines[0].trim();
          if (firstLine.includes('graph') && firstLine.includes('--') && firstLine.length > 20) {
            // 如果图表定义和内容在同一行，尝试分离它们
            const graphMatch = firstLine.match(/^(graph\s+\w+)\s+(.*)$/i);
            if (graphMatch) {
              lines[0] = graphMatch[1];
              lines.splice(1, 0, graphMatch[2]);
            }
          }
          
          // 处理每一行，确保正确的格式
          lines = lines.map((line, index) => {
            let cleanLine = line.trim();
            
            // 跳过空行和图表定义行
            if (index === 0 || !cleanLine) return line;
            
            // 保留原始行，Mermaid库能够正确处理带条件文本的箭头语法
            return line;
          }).filter(line => line.trim());
          
          mermaidCode = lines.join('\n');
        } else if (rawCode.includes('--')) {
          // 如果没有图表定义但包含箭头，添加标准graph TD定义
          console.warn('检测到箭头但缺少图表定义，添加graph TD');
          
          // 保留原始代码结构，Mermaid库能够正确处理带条件文本的箭头语法
          mermaidCode = `graph TD\n${rawCode}`;
        } else if (/\b(graph|flowchart)\b/i.test(rawCode)) {
          // 有图表定义但格式可能有问题
          console.warn('有图表定义但可能格式有误，尝试格式化');
          mermaidCode = rawCode;
        } else {
          // 完全无法识别的格式，使用简单的默认图表
          console.warn('无法识别图表格式，使用最简单的默认图表');
          mermaidCode = `graph TD\nA[开始] --\u003e B[结束]`;
          setError('图表格式无法识别，已使用最简单的默认图表');
        }
        
        console.log('Final mermaid code before rendering:', mermaidCode);
        
        try {
          // 渲染图表
          const result = await mermaid.render(graphId, mermaidCode);
          console.log('Mermaid render result:', result);
          
          // 更新DOM - 优化Ref渲染逻辑（确保容器存在）
          if (containerRef.current) {
            containerRef.current.innerHTML = result.svg;
            const svgElement = containerRef.current.querySelector('svg');
            if (svgElement) {
              svgElement.style.maxWidth = '100%';
              svgElement.style.height = 'auto';
              svgElement.style.display = 'block';
              svgElement.style.margin = '0 auto';
            }
          }
        } catch (renderError) {
          console.error('Mermaid渲染失败，尝试使用更简单的格式:', renderError);
          
          // 如果渲染失败，尝试使用极简模式
          const simpleCode = `graph TD\nA[节点1] --\u003e B[节点2]`;
          console.log('尝试使用极简图表代码:', simpleCode);
          
          try {
            const simpleResult = await mermaid.render(graphId + '-simple', simpleCode);
            
            if (containerRef.current) {
              containerRef.current.innerHTML = simpleResult.svg;
              const svgElement = containerRef.current.querySelector('svg');
              if (svgElement) {
                svgElement.style.maxWidth = '100%';
                svgElement.style.height = 'auto';
              }
            }
            
            setError('原图表渲染失败，已显示示例图表。请检查您的图表语法。');
          } catch (simpleRenderError) {
            console.error('极简图表渲染也失败:', simpleRenderError);
            // 显示一个静态的错误图表描述
            if (containerRef.current) {
              containerRef.current.innerHTML = `
                <div style="text-align: center; padding: 40px; font-family: Arial, sans-serif;">
                  <div style="font-size: 24px; margin-bottom: 10px;">📊</div>
                  <div style="color: #666; font-size: 18px;">图表渲染区域</div>
                  <div style="color: #999; font-size: 14px; margin-top: 10px;">示例格式: graph TD\nA[开始] --&gt; B[结束]</div>
                </div>
              `;
            }
          }
        }
        
      } catch (err) {
        console.error('Mermaid渲染过程中出现严重错误:', err);
        console.error('错误详情:', err.stack);
        
        // 提供最详细的错误信息
        let errorMessage = '渲染失败';
        if (err.message) {
          errorMessage += `: ${err.message}`;
        } else {
          errorMessage += ': 未知错误';
        }
        
        // 针对常见错误的具体修复建议
        if (err.message) {
          errorMessage += '\n\n修复建议：';
          
          if (err.message.includes('Expecting')) {
            errorMessage += '\n- 确保每个节点和连接都在单独的行上';
            errorMessage += '\n- 检查箭头语法是否正确 (使用 --> )';
          }
          
          if (err.message.includes('NODE_STRING')) {
            errorMessage += '\n- 节点名称必须使用方括号 [] 或圆括号 ()';
            errorMessage += '\n- 例如: A[开始] 或 A(开始)';
          }
          
          if (err.message.includes('NEWLINE')) {
            errorMessage += '\n- 图表定义行后必须换行';
            errorMessage += '\n- 正确格式: graph TD\n  A --> B';
          }
        }
        
        errorMessage += '\n\n最简单的正确格式示例:\ngraph TD\nA[开始] --> B[结束]';
        
        setError(errorMessage);
        
        // 显示错误和原始代码，使用更清晰的格式
        if (containerRef.current) {
          containerRef.current.innerHTML = `
            <div style="color: #d32f2f; padding: 15px; background-color: #ffebee; border-radius: 4px; margin-bottom: 10px; font-family: Arial, sans-serif;">
              ${errorMessage.replace(/\n/g, '<br>')}
            </div>
            <div style="background-color: #f5f5f5; padding: 15px; border-radius: 4px; overflow-x: auto; margin-bottom: 10px;">
              <div style="color: #666; margin-bottom: 8px; font-weight: bold;">您的代码:</div>
              <pre style="margin: 0; white-space: pre-wrap; word-break: break-all; font-family: monospace; font-size: 13px;">
                ${typeof code === 'string' ? code : JSON.stringify(code)}
              </pre>
            </div>
            <div style="background-color: #e8f5e9; padding: 15px; border-radius: 4px;">
              <div style="color: #2e7d32; margin-bottom: 8px; font-weight: bold;">请尝试使用以下格式:</div>
              <pre style="margin: 0; background-color: #fff; padding: 10px; border-radius: 4px; border: 1px solid #c8e6c9; font-family: monospace; font-size: 13px;">
                graph TD
                A[开始] --> B[处理]
                B --> C[结束]
              </pre>
            </div>
          `;
        }
      } finally {
        setIsLoading(false);
      }
    };
    
    renderMermaidChart();
  }, [code, id]);
  
  // 使用React安全的方式渲染内容
  return (
    <div 
      className="mermaid-renderer"
      style={{
        padding: '15px',
        minHeight: '200px',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#f9f9f9',
        borderRadius: '6px',
        border: '1px solid #e0e0e0',
        margin: '10px 0',
        position: 'relative'
      }}
    >
      {isLoading && (
        <div style={{ 
          color: '#666', 
          fontSize: '16px',
          padding: '20px',
          textAlign: 'center'
        }}>图表渲染中...</div>
      )}
      
      {error && (
        <div 
          style={{
            color: '#d32f2f', 
            padding: '15px 20px', 
            backgroundColor: '#ffebee', 
            borderRadius: '4px', 
            fontSize: '14px', 
            width: '100%', 
            textAlign: 'center', 
            border: '1px solid #ffcdd2'
          }}
        >
          {error}
        </div>
      )}
      
      {/* 使用ref直接操作DOM来渲染SVG内容 */}
      <div 
        ref={containerRef}
        style={{ 
          width: '100%', 
          minHeight: '150px',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          overflowX: 'auto'
        }}
      >
        {/* 如果容器为空且不在加载状态，显示后备内容 */}
        {!isLoading && containerRef.current && !containerRef.current.children.length && (
          <div style={{ 
            color: '#757575', 
            fontSize: '14px',
            padding: '20px',
            textAlign: 'center'
          }}>
            图表渲染区域
          </div>
        )}
      </div>
    </div>
  );
};

export default MermaidRenderer;