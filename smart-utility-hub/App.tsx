
import React, { useState } from 'react';
import Sidebar from './components/Sidebar';
import PDFToolbox from './components/PDFToolbox';
import ImageToolbox from './components/ImageToolbox';
import MindMapToolbox from './components/MindMapToolbox';
import MusicToolbox from './components/MusicToolbox';
import { ToolCategory } from './types';

const App: React.FC = () => {
  const [activeCategory, setActiveCategory] = useState<ToolCategory>(ToolCategory.PDF);

  const renderContent = () => {
    switch (activeCategory) {
      case ToolCategory.PDF:
        return <PDFToolbox />;
      case ToolCategory.IMAGE:
        return <ImageToolbox />;
      case ToolCategory.MINDMAP:
        return <MindMapToolbox />;
      case ToolCategory.MUSIC:
        return <MusicToolbox />;
      default:
        return <div className="p-8">请从侧边栏选择一个工具开始使用。</div>;
    }
  };

  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden text-slate-900">
      <Sidebar 
        activeCategory={activeCategory} 
        onSelect={setActiveCategory} 
      />
      
      <main className="flex-1 flex flex-col overflow-hidden relative">
        <header className="h-16 border-b bg-white flex items-center px-8 shadow-sm z-10">
          <h1 className="text-xl font-bold text-slate-800">
            {activeCategory === ToolCategory.PDF && 'PDF 处理中心'}
            {activeCategory === ToolCategory.IMAGE && '图像处理中心'}
            {activeCategory === ToolCategory.MINDMAP && 'AI 思维导图'}
            {activeCategory === ToolCategory.MUSIC && '音乐与歌词编辑'}
          </h1>
        </header>
        
        <div className="flex-1 overflow-y-auto p-4 md:p-8">
          <div className="max-w-6xl mx-auto h-full">
            {renderContent()}
          </div>
        </div>
      </main>
    </div>
  );
};

export default App;
