import React, { useEffect, useRef } from 'react';
import 'katex/dist/katex.min.css';
import katex from 'katex';

// KaTeX公式渲染组件
const KaTeXRenderer = ({ formula, displayMode = false }) => {
  const containerRef = useRef(null);

  useEffect(() => {
    if (!containerRef.current || !formula) return;

    try {
      // 清理可能的[object Object]字符串和其他无效字符
      let cleanFormula = String(formula || '').trim();
      cleanFormula = cleanFormula.replace(/\[object Object\]/g, '');
      
      // 如果公式已经包含$符号，移除它们
      if ((cleanFormula.startsWith('$') && cleanFormula.endsWith('$')) || 
          (cleanFormula.startsWith('$$') && cleanFormula.endsWith('$$'))) {
        cleanFormula = cleanFormula.replace(/^\$+|\$+$/g, '').trim();
      }
      
      // 如果公式为空，不渲染
      if (!cleanFormula) {
        containerRef.current.innerHTML = '';
        return;
      }

      // 使用KaTeX渲染公式
      katex.render(cleanFormula, containerRef.current, {
        throwOnError: false,
        displayMode: displayMode,
        trust: true,
        strict: false,
        output: 'html',
      });
    } catch (error) {
      console.error('KaTeX渲染错误:', error);
      containerRef.current.innerHTML = `<span class="katex-error" style="color: #e53e3e;">公式渲染错误: ${error.message}</span>`;
    }
  }, [formula, displayMode]);

  return (
    <span
      ref={containerRef}
      className={`katex-renderer ${displayMode ? 'display-mode' : 'inline-mode'}`}
    />
  );
};

export default KaTeXRenderer;