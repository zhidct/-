
import React, { useState } from 'react';
import { editImageBackground } from '../services/gemini';

const ImageToolbox: React.FC = () => {
  const [activeTool, setActiveTool] = useState<'compress' | 'convert' | 'id-photo'>('compress');
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);
  const [processedImage, setProcessedImage] = useState<string | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        setSelectedImage(e.target?.result as string);
        setProcessedImage(null);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleIdPhotoGen = async (color: string) => {
    if (!selectedImage) return;
    setProcessing(true);
    setProcessedImage(null);
    try {
      const result = await editImageBackground(selectedImage, color);
      if (result) {
        setProcessedImage(result);
      } else {
        alert("AI 处理未返回结果，请更换一张更清晰的人像图。");
      }
    } catch (err) {
      console.error(err);
      alert("AI 处理失败，请检查网络后重试。");
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="space-y-8 max-w-4xl mx-auto pb-12">
      <div className="grid grid-cols-3 gap-4">
        {[
          { id: 'compress', label: '智能压缩', icon: 'fa-compress-arrows-alt' },
          { id: 'convert', label: '格式转换', icon: 'fa-exchange-alt' },
          { id: 'id-photo', label: '证件照制作', icon: 'fa-id-badge' },
        ].map((tool) => (
          <button
            key={tool.id}
            onClick={() => {
                setActiveTool(tool.id as any);
                setProcessedImage(null);
            }}
            className={`p-6 rounded-2xl border-2 flex flex-col items-center gap-3 transition-all ${
              activeTool === tool.id 
                ? 'border-indigo-600 bg-indigo-50 text-indigo-700 shadow-md' 
                : 'border-slate-100 bg-white text-slate-500 hover:border-slate-200'
            }`}
          >
            <i className={`fas ${tool.icon} text-2xl`}></i>
            <span className="font-bold text-sm">{tool.label}</span>
          </button>
        ))}
      </div>

      <div className="bg-white rounded-3xl shadow-xl border p-8">
        {!selectedImage ? (
          <div className="flex flex-col items-center justify-center h-64 border-4 border-dashed border-slate-100 rounded-2xl bg-slate-50 group hover:border-indigo-200 transition-colors">
            <i className="fas fa-image text-4xl text-slate-300 mb-4 group-hover:text-indigo-400 transition-colors"></i>
            <p className="text-slate-600 font-medium">拖拽或点击上传图片</p>
            <input type="file" onChange={handleFileChange} accept="image/*" className="absolute opacity-0 w-full h-full cursor-pointer" />
          </div>
        ) : (
          <div className="space-y-8">
            <div className="flex flex-col md:flex-row gap-8 items-start">
              <div className="w-full md:w-1/2 space-y-4">
                <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">原始预览</p>
                <div className="aspect-square bg-slate-100 rounded-2xl overflow-hidden shadow-inner flex items-center justify-center">
                  <img src={selectedImage} alt="原始图片" className="max-w-full max-h-full object-contain" />
                </div>
                <button onClick={() => {setSelectedImage(null); setProcessedImage(null);}} className="text-xs text-red-500 font-bold flex items-center gap-2 hover:bg-red-50 px-3 py-2 rounded-lg transition-colors">
                  <i className="fas fa-trash"></i> 重选图片
                </button>
              </div>

              <div className="w-full md:w-1/2 space-y-6">
                {activeTool === 'compress' && (
                  <div className="space-y-6 animate-in slide-in-from-right duration-300">
                    <h3 className="text-xl font-bold">智能无损压缩</h3>
                    <p className="text-sm text-slate-500">在肉眼不可见损失的前提下最大限度缩小体积。</p>
                    <div className="space-y-3">
                      <label className="text-sm font-semibold text-slate-700">目标文件大小 (KB)</label>
                      <input type="number" defaultValue={200} className="w-full p-3 bg-slate-50 border rounded-xl outline-none focus:ring-2 focus:ring-indigo-500" />
                    </div>
                    <button className="w-full py-4 bg-indigo-600 text-white rounded-2xl font-bold hover:bg-indigo-700 shadow-lg transition-all">
                      开始执行
                    </button>
                  </div>
                )}

                {activeTool === 'convert' && (
                  <div className="space-y-6 animate-in slide-in-from-right duration-300">
                    <h3 className="text-xl font-bold">格式转换</h3>
                    <p className="text-sm text-slate-500">支持主流格式互转，自动保留 Exif 信息。</p>
                    <div className="grid grid-cols-2 gap-3">
                      {['JPG', 'PNG', 'WebP', 'AVIF', 'HEIC'].map(fmt => (
                        <button key={fmt} className="py-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold hover:bg-slate-100 hover:border-indigo-300 transition-all">
                          转换为 {fmt}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {activeTool === 'id-photo' && (
                  <div className="space-y-6 animate-in slide-in-from-right duration-300">
                    <h3 className="text-xl font-bold">AI 智能证件照</h3>
                    <div className="space-y-4">
                        <p className="text-sm text-slate-500 font-medium">1. 选择背景色：</p>
                        <div className="flex gap-4">
                          <button onClick={() => handleIdPhotoGen('red')} className="w-12 h-12 rounded-full bg-red-500 border-4 border-white shadow-md hover:scale-110 active:scale-95 transition-all" title="红底"></button>
                          <button onClick={() => handleIdPhotoGen('blue')} className="w-12 h-12 rounded-full bg-blue-500 border-4 border-white shadow-md hover:scale-110 active:scale-95 transition-all" title="蓝底"></button>
                          <button onClick={() => handleIdPhotoGen('white')} className="w-12 h-12 rounded-full bg-white border-2 border-slate-200 shadow-md hover:scale-110 active:scale-95 transition-all" title="白底"></button>
                        </div>
                    </div>
                    <div className="space-y-4">
                        <p className="text-sm text-slate-500 font-medium">2. 尺寸规格：</p>
                        <div className="flex flex-wrap gap-2">
                            <button className="px-3 py-1.5 bg-indigo-600 text-white text-xs font-bold rounded-full">标准 1 寸</button>
                            <button className="px-3 py-1.5 bg-slate-100 text-xs font-bold rounded-full hover:bg-slate-200">2 寸</button>
                            <button className="px-3 py-1.5 bg-slate-100 text-xs font-bold rounded-full hover:bg-slate-200">护照</button>
                        </div>
                    </div>
                    {processing && (
                      <div className="flex flex-col items-center gap-3 p-6 bg-indigo-50 rounded-2xl border border-indigo-100 text-indigo-600 font-bold animate-pulse">
                        <i className="fas fa-spinner fa-spin text-2xl"></i>
                        <span>AI 正在进行云端智能抠图...</span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            {processedImage && (
               <div className="mt-8 pt-8 border-t animate-in fade-in zoom-in duration-500">
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4">处理结果</p>
                  <div className="flex flex-col md:flex-row gap-8 items-center bg-slate-50 p-6 rounded-3xl border border-slate-100">
                    <div className="bg-white p-2 shadow-2xl rounded-lg">
                      <img src={processedImage} alt="生成结果" className="w-40 h-56 object-cover" />
                    </div>
                    <div className="flex-1 space-y-4">
                        <div className="space-y-1">
                          <h4 className="font-bold text-slate-800 text-lg">证件照已生成</h4>
                          <p className="text-sm text-slate-500">已自动完成人物抠图、换底及边缘平滑处理。</p>
                        </div>
                        <button className="flex items-center justify-center gap-2 px-8 py-4 bg-emerald-500 text-white rounded-2xl font-bold hover:bg-emerald-600 shadow-lg transition-all w-full md:w-auto">
                           <i className="fas fa-download"></i> 保存高清图片
                        </button>
                    </div>
                  </div>
               </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default ImageToolbox;
