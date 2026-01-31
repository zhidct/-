
import React, { useState, useEffect, useRef } from 'react';
import { convertTextToMindmap } from '../services/gemini';
import { MindMapTemplate } from '../types';

const TEMPLATES: MindMapTemplate[] = [
  {
    id: 'project',
    name: '项目规划',
    icon: 'fa-tasks',
    description: '快速梳理项目阶段与目标',
    code: 'mindmap\n  root((项目名称))\n    启动阶段\n      需求分析\n      团队组建\n    执行阶段\n      原型设计\n      编码开发\n      测试迭代\n    收尾阶段\n      验收交付\n      项目总结'
  },
  {
    id: 'swot',
    name: 'SWOT 分析',
    icon: 'fa-chart-pie',
    description: '评估优势、劣势、机会与威胁',
    code: 'mindmap\n  root((战略分析))\n    优势 (Strengths)\n      核心竞争力\n      品牌影响力\n    劣势 (Weaknesses)\n      资金链压力\n      人才储备不足\n    机会 (Opportunities)\n      政策红利\n      市场空白点\n    威胁 (Threats)\n      竞品降价\n      原材料成本上升'
  }
];

const MindMapToolbox: React.FC = () => {
  const [inputText, setInputText] = useState('');
  const [mermaidCode, setMermaidCode] = useState(TEMPLATES[0].code);
  const [loading, setLoading] = useState(false);
  const [mermaidLib, setMermaidLib] = useState<any>(null);
  const chartRef = useRef<HTMLDivElement>(null);

  // 异步加载 Mermaid
  useEffect(() => {
    import('mermaid').then(m => {
      // Fix: Use any cast to handle potential ESM/CJS interop issues and avoid TypeScript Property 'initialize' does not exist error
      const instance = (m as any).default || m;
      if (instance && typeof instance.initialize === 'function') {
        instance.initialize({ 
          startOnLoad: false, 
          theme: 'base',
          securityLevel: 'loose'
        });
        setMermaidLib(instance);
      }
    }).catch(err => console.error("Failed to load mermaid", err));
  }, []);

  const renderDiagram = async () => {
    if (!chartRef.current || !mermaidLib) return;
    
    try {
      const uniqueId = `mermaid-${Math.random().toString(36).substr(2, 9)}`;
      chartRef.current.innerHTML = `<pre class="mermaid" id="${uniqueId}">${mermaidCode}</pre>`;
      
      const elements = chartRef.current.querySelectorAll('.mermaid');
      if (elements.length > 0) {
        await mermaidLib.run({
          nodes: Array.from(elements) as HTMLElement[],
          suppressErrors: true
        });
      }
    } catch (err) {
      console.error("Mermaid 渲染失败:", err);
    }
  };

  useEffect(() => {
    if (mermaidLib) {
      const timer = setTimeout(renderDiagram, 300);
      return () => clearTimeout(timer);
    }
  }, [mermaidCode, mermaidLib]);

  const generateFromAI = async () => {
    if (!inputText.trim()) return;
    setLoading(true);
    try {
      const code = await convertTextToMindmap(inputText);
      setMermaidCode(code);
    } catch (err) {
      alert("AI 生成失败，请检查 API Key。");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full gap-6 pb-12 animate-in fade-in duration-500">
      <div className="bg-white p-6 rounded-3xl shadow-sm border">
        <h3 className="font-bold text-slate-800 text-sm mb-4 flex items-center gap-2">
           <i className="fas fa-th-large text-indigo-500"></i> 选择模板
        </h3>
        <div className="flex gap-3 overflow-x-auto pb-2">
          {TEMPLATES.map((tpl) => (
            <button
              key={tpl.id}
              onClick={() => setMermaidCode(tpl.code)}
              className={`flex-shrink-0 flex flex-col items-center p-4 rounded-2xl border-2 transition-all min-w-[120px] ${mermaidCode === tpl.code ? 'border-indigo-600 bg-indigo-50' : 'border-slate-50 hover:bg-slate-50'}`}
            >
              <i className={`fas ${tpl.icon} text-lg mb-1 ${mermaidCode === tpl.code ? 'text-indigo-600' : 'text-slate-400'}`}></i>
              <span className="text-xs font-bold text-slate-700">{tpl.name}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 flex-1 min-h-[400px]">
        <div className="lg:col-span-1 bg-white p-6 rounded-3xl shadow-sm border flex flex-col gap-4">
          <h3 className="font-bold text-slate-800 flex items-center gap-2 text-sm">
            <i className="fas fa-magic text-purple-500"></i> AI 转换
          </h3>
          <textarea
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder="粘贴一段文字..."
            className="flex-1 w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-2 focus:ring-purple-500 text-sm"
          />
          <button 
            onClick={generateFromAI}
            disabled={loading || !inputText}
            className="w-full py-4 bg-purple-600 text-white rounded-2xl font-bold shadow-lg disabled:opacity-50"
          >
            {loading ? '分析中...' : '生成导图'}
          </button>
        </div>

        <div className="lg:col-span-2 bg-white rounded-3xl shadow-sm border flex flex-col overflow-hidden">
          <div className="p-4 border-b bg-slate-50 flex justify-between items-center text-[10px] font-bold text-slate-400 uppercase">
             预览画布 {!mermaidLib && "(加载引擎中...)"}
          </div>
          <div className="flex-1 overflow-auto bg-[#fafafa] p-4 flex items-center justify-center">
            <div ref={chartRef} className="mermaid-container w-full h-full flex items-center justify-center"></div>
          </div>
        </div>
      </div>
      
      <div className="bg-white p-4 rounded-2xl shadow-sm border">
         <textarea 
            value={mermaidCode}
            onChange={(e) => setMermaidCode(e.target.value)}
            className="w-full p-4 font-mono text-xs bg-slate-900 text-emerald-400 rounded-xl outline-none"
            rows={4}
         />
      </div>
    </div>
  );
};

export default MindMapToolbox;
