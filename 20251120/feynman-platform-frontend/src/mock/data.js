// src/mock/data.js
// Mock数据，用于在无后端环境下演示知识点管理功能

export const mockKnowledgePoints = [
  {
    _id: 'kp_1762356329625',
    title: '富文本功能演示',
    content: '# 富文本功能演示\n\n## 表格示例\n| 姓名 | 年龄 | 职业 |\n|------|------|------|\n| 张三 | 28   | 工程师 |\n| 李四 | 32   | 设计师 |\n| 王五 | 45   | 产品经理 |\n\n## 数学公式示例\n$$E = mc^2$$\n\n$$\\int_0^1 x^2 dx = \\frac{1}{3}$$\n\n## Mermaid图表示例\n```mermaid\nflowchart TD\n    A[开始] --> B[学习React]\n    B --> C[掌握JavaScript]\n    C --> D[了解CSS]\n    D --> E[构建应用]\n    E --> F[部署上线]\n    F --> G[结束]\n```\n\n## 其他富文本功能\n- **粗体文本**\n- *斜体文本*\n- [链接示例](https://example.com)\n- 有序列表\n- 无序列表',
    createdAt: '2024-01-01T00:00:00.000Z',
    updatedAt: '2024-01-01T00:00:00.000Z'
  },
  {
    _id: 'kp_1762356329626',
    title: 'React基础学习笔记',
    content: '# React基础学习笔记\n\n## 核心概念\n- 组件\n- Props\n- State\n- 生命周期\n\n## 组件类型\n| 类型 | 特点 | 示例 |\n|------|------|------|\n| 函数组件 | 简洁，使用Hooks | function MyComponent() { return <div />; } |\n| 类组件 | 完整，有this | class MyComponent extends React.Component { render() { return <div />; } } |\n\n## React Hooks示例代码\n```javascript\nfunction Counter() {\n  // 代码示例\n  console.log("这是React Hooks示例");\n}\n```',
    createdAt: '2024-01-02T00:00:00.000Z',
    updatedAt: '2024-01-02T00:00:00.000Z'
  }
];

// 初始化本地存储 - 仅在首次加载时初始化
let hasInitialized = false;
export const initializeMockData = () => {
  try {
    // 确保只初始化一次
    if (!hasInitialized) {
      const existingData = localStorage.getItem('knowledgePoints');
      if (!existingData) {
        localStorage.setItem('knowledgePoints', JSON.stringify(mockKnowledgePoints));
        console.log('已初始化Mock知识点数据');
      }
      hasInitialized = true;
    }
  } catch (error) {
    console.error('初始化Mock数据失败:', error);
  }
};