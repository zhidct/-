
import React, { useState, useEffect } from 'react';
import { ToolCategory } from '../types';

interface SidebarProps {
  activeCategory: ToolCategory;
  onSelect: (category: ToolCategory) => void;
}

const Sidebar: React.FC<SidebarProps> = ({ activeCategory, onSelect }) => {
  const [isOnline, setIsOnline] = useState(navigator.onLine);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const menuItems = [
    { id: ToolCategory.PDF, icon: 'fa-file-pdf', label: 'PDF 工具', color: 'bg-red-500' },
    { id: ToolCategory.IMAGE, icon: 'fa-image', label: '图像处理', color: 'bg-blue-500' },
    { id: ToolCategory.MINDMAP, icon: 'fa-project-diagram', label: '思维导图', color: 'bg-purple-500' },
    { id: ToolCategory.MUSIC, icon: 'fa-music', label: '音乐编辑', color: 'bg-emerald-500' },
  ];

  return (
    <aside className="w-20 md:w-64 bg-white border-r h-full flex flex-col">
      <div className="p-6 flex items-center justify-center md:justify-start gap-3">
        <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white shadow-lg">
          <i className="fas fa-tools text-lg"></i>
        </div>
        <span className="hidden md:block font-bold text-xl text-slate-900 tracking-tight">常用工具箱</span>
      </div>

      <nav className="flex-1 px-3 mt-4 space-y-2">
        {menuItems.map((item) => (
          <button
            key={item.id}
            onClick={() => onSelect(item.id)}
            className={`w-full flex items-center gap-4 px-3 py-4 rounded-xl transition-all duration-200 group ${
              activeCategory === item.id
                ? 'bg-slate-100 text-slate-900'
                : 'text-slate-500 hover:bg-slate-50 hover:text-slate-700'
            }`}
          >
            <div className={`w-10 h-10 rounded-lg flex items-center justify-center transition-transform group-hover:scale-110 ${
              activeCategory === item.id ? item.color + ' text-white shadow-md' : 'bg-slate-100'
            }`}>
              <i className={`fas ${item.icon}`}></i>
            </div>
            <span className="hidden md:block font-medium">{item.label}</span>
          </button>
        ))}
      </nav>

      <div className="p-4 border-t space-y-3">
        <div className="hidden md:block bg-indigo-50 rounded-lg p-4">
          <div className="flex items-center justify-between mb-1">
            <p className="text-[10px] font-bold text-indigo-600 uppercase">系统状态</p>
            <div className={`w-2 h-2 rounded-full ${isOnline ? 'bg-emerald-500 animate-pulse' : 'bg-red-500'}`}></div>
          </div>
          <p className="text-xs text-slate-600">
            {isOnline ? '在线：AI 增强模式开启' : '离线：本地模式运行中'}
          </p>
        </div>
        
        <div className="md:hidden flex justify-center">
            <div className={`w-3 h-3 rounded-full border-2 border-white shadow-sm ${isOnline ? 'bg-emerald-500' : 'bg-red-500'}`}></div>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
