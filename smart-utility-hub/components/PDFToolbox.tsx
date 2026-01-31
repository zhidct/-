
import React, { useState } from 'react';

const PDFToolbox: React.FC = () => {
  const [files, setFiles] = useState<File[]>([]);
  const [activeTab, setActiveTab] = useState<'merge' | 'split' | 'image2pdf'>('merge');
  const [processing, setProcessing] = useState(false);
  
  // 拆分专用状态
  const [splitFile, setSplitFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState<number>(0);
  const [pageRange, setPageRange] = useState<string>('');

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setFiles([...files, ...Array.from(e.target.files)]);
    }
  };

  const loadPdfLib = async () => {
    try {
      const mod = await import('https://esm.sh/pdf-lib@1.17.1');
      return mod.PDFDocument;
    } catch (err) {
      console.error("Failed to load pdf-lib:", err);
      throw new Error("PDF 库加载失败，请检查网络连接");
    }
  };

  const handleSplitFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setProcessing(true);
      try {
        const PDFDocument = await loadPdfLib();
        const arrayBuffer = await file.arrayBuffer();
        const pdf = await PDFDocument.load(arrayBuffer, { ignoreEncryption: true });
        setPageCount(pdf.getPageCount());
        setSplitFile(file);
        setPageRange(`1-${pdf.getPageCount()}`);
      } catch (err) {
        alert("无法读取 PDF 信息：" + (err instanceof Error ? err.message : "文件可能已损坏或受保护"));
        setSplitFile(null);
      } finally {
        setProcessing(false);
      }
    }
  };

  const removeFile = (index: number) => {
    setFiles(files.filter((_, i) => i !== index));
  };

  const mergePdfs = async () => {
    if (files.length < 2) return alert("请至少选择两个 PDF 文件进行合并");
    setProcessing(true);
    try {
      const PDFDocument = await loadPdfLib();
      const mergedPdf = await PDFDocument.create();
      for (const file of files) {
        const arrayBuffer = await file.arrayBuffer();
        const pdf = await PDFDocument.load(arrayBuffer, { ignoreEncryption: true });
        const copiedPages = await mergedPdf.copyPages(pdf, pdf.getPageIndices());
        copiedPages.forEach((page: any) => mergedPdf.addPage(page));
      }
      // Fix: cast pdfBytes to any to prevent unknown type error in Blob constructor
      const pdfBytes = await mergedPdf.save() as any;
      const blob = new Blob([pdfBytes], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = "merged_document.pdf";
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 100);
    } catch (err) {
      alert("合并失败：" + (err instanceof Error ? err.message : "未知错误"));
    } finally {
      setProcessing(false);
    }
  };

  const splitPdf = async () => {
    if (!splitFile || !pageRange) return;
    setProcessing(true);
    try {
      const PDFDocument = await loadPdfLib();
      const arrayBuffer = await splitFile.arrayBuffer();
      const srcPdf = await PDFDocument.load(arrayBuffer, { ignoreEncryption: true });
      const newPdf = await PDFDocument.create();
      
      // 解析页码范围并去重排序: "1, 3, 5-10"
      const indicesSet = new Set<number>();
      const parts = pageRange.split(',').map(p => p.trim());
      
      for (const part of parts) {
        if (part.includes('-')) {
          const [start, end] = part.split('-').map(Number);
          if (!isNaN(start) && !isNaN(end)) {
            const low = Math.min(start, end);
            const high = Math.max(start, end);
            for (let i = low; i <= high; i++) {
              if (i >= 1 && i <= pageCount) indicesSet.add(i - 1);
            }
          }
        } else {
          const p = Number(part);
          if (!isNaN(p) && p >= 1 && p <= pageCount) indicesSet.add(p - 1);
        }
      }

      const sortedIndices = Array.from(indicesSet).sort((a, b) => a - b);
      if (sortedIndices.length === 0) throw new Error("所选页码范围无效或超出范围");

      const copiedPages = await newPdf.copyPages(srcPdf, sortedIndices);
      copiedPages.forEach((page: any) => newPdf.addPage(page));
      
      // Fix: cast pdfBytes to any to prevent unknown type error in Blob constructor
      const pdfBytes = await newPdf.save() as any;
      const blob = new Blob([pdfBytes], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `extracted_${splitFile.name}`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 100);
    } catch (err) {
      alert("拆分失败: " + (err instanceof Error ? err.message : "未知错误"));
    } finally {
      setProcessing(false);
    }
  };

  const imagesToPdf = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const imgFiles = Array.from(e.target.files || []);
    if (imgFiles.length === 0) return;
    setProcessing(true);
    try {
      const { jsPDF } = (await import('https://esm.sh/jspdf@2.5.1')) as any;
      const pdf = new jsPDF();
      for (let i = 0; i < imgFiles.length; i++) {
        const file = imgFiles[i];
        const imageData = await new Promise<string>((resolve) => {
          const reader = new FileReader();
          reader.onload = (e) => resolve(e.target?.result as string);
          // Fix: ensure file is treated as a Blob for readAsDataURL to prevent unknown type issues
          reader.readAsDataURL(file as Blob);
        });
        if (i > 0) pdf.addPage();
        const imgProps = pdf.getImageProperties(imageData);
        const pdfWidth = pdf.internal.pageSize.getWidth();
        const pdfHeight = (imgProps.height * pdfWidth) / imgProps.width;
        pdf.addImage(imageData, 'JPEG', 0, 0, pdfWidth, pdfHeight);
      }
      pdf.save("images_converted.pdf");
    } catch (err) {
      alert("图片转 PDF 失败");
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500 pb-12">
      <div className="flex bg-white p-1 rounded-xl shadow-sm border max-w-sm">
        {(['merge', 'split', 'image2pdf'] as const).map((tab) => (
          <button 
            key={tab}
            onClick={() => {
              setActiveTab(tab); 
              setFiles([]); 
              setSplitFile(null);
              setPageCount(0);
            }}
            className={`flex-1 py-2 px-4 rounded-lg text-xs font-bold transition-all ${activeTab === tab ? 'bg-indigo-600 text-white shadow' : 'text-slate-600 hover:bg-slate-50'}`}
          >
            {tab === 'merge' ? '合并' : tab === 'split' ? '拆分' : '图片转PDF'}
          </button>
        ))}
      </div>

      {activeTab === 'merge' && (
        <div className="space-y-6">
          <div className="bg-white p-6 rounded-2xl shadow-sm border">
            <h3 className="text-lg font-semibold mb-4 text-slate-800">合并 PDF 文件</h3>
            <label className="flex flex-col items-center justify-center w-full h-40 border-2 border-dashed border-slate-300 rounded-xl cursor-pointer hover:bg-slate-50 transition-colors">
              <div className="flex flex-col items-center justify-center pt-5 pb-6">
                <i className="fas fa-cloud-upload-alt text-3xl text-slate-400 mb-2"></i>
                <p className="text-sm text-slate-700">点击或拖拽上传 PDF</p>
              </div>
              <input type="file" className="hidden" multiple accept="application/pdf" onChange={handleFileChange} />
            </label>
          </div>
          {files.length > 0 && (
            <div className="bg-white rounded-2xl shadow-sm border overflow-hidden">
              <ul className="divide-y max-h-60 overflow-y-auto">
                {files.map((file, idx) => (
                  <li key={idx} className="px-6 py-4 flex items-center justify-between hover:bg-slate-50">
                    <div className="flex items-center gap-3 overflow-hidden text-sm">
                      <i className="fas fa-file-pdf text-red-500"></i>
                      <span className="truncate text-slate-700">{file.name}</span>
                    </div>
                    <button onClick={() => removeFile(idx)} className="text-slate-400 hover:text-red-500"><i className="fas fa-times"></i></button>
                  </li>
                ))}
              </ul>
              <div className="p-6 bg-slate-50 border-t">
                <button 
                  onClick={mergePdfs}
                  disabled={processing}
                  className="w-full bg-indigo-600 text-white py-3 rounded-xl font-bold hover:bg-indigo-700 disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {processing ? <i className="fas fa-spinner fa-spin"></i> : null}
                  {processing ? '正在处理...' : '执行合并并导出'}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {activeTab === 'split' && (
        <div className="max-w-xl mx-auto space-y-6">
          <div className="bg-white p-8 rounded-3xl shadow-sm border">
            {!splitFile ? (
              <div className="text-center">
                <div className="w-16 h-16 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
                  <i className="fas fa-file-export text-2xl"></i>
                </div>
                <h3 className="text-xl font-bold text-slate-800 mb-2">提取/拆分 PDF</h3>
                <p className="text-sm text-slate-500 mb-6">上传一个文件，选择您想要提取的页码范围。</p>
                <label className="block">
                  <span className="sr-only">选择文件</span>
                  <input 
                    type="file" 
                    accept="application/pdf"
                    onChange={handleSplitFileChange}
                    className="block w-full text-sm text-slate-500 file:mr-4 file:py-3 file:px-6 file:rounded-full file:border-0 file:text-sm file:font-bold file:bg-indigo-600 file:text-white hover:file:bg-indigo-700 cursor-pointer"
                  />
                </label>
              </div>
            ) : (
              <div className="space-y-6 animate-in slide-in-from-bottom-4 duration-300">
                <div className="flex items-center gap-4 bg-slate-50 p-4 rounded-2xl border border-slate-100">
                  <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center shadow-sm">
                    <i className="fas fa-file-pdf text-red-500 text-xl"></i>
                  </div>
                  <div className="flex-1 overflow-hidden">
                    <p className="text-sm font-bold text-slate-800 truncate">{splitFile.name}</p>
                    <p className="text-xs text-slate-500">共 {pageCount} 页</p>
                  </div>
                  <button onClick={() => setSplitFile(null)} className="text-slate-400 hover:text-red-500 p-2">
                    <i className="fas fa-sync-alt"></i>
                  </button>
                </div>

                <div className="space-y-3">
                  <label className="text-sm font-bold text-slate-700 flex justify-between">
                    <span>设置提取页码范围</span>
                    <span className="text-indigo-600 text-xs font-mono">1 - {pageCount}</span>
                  </label>
                  <input 
                    type="text"
                    value={pageRange}
                    onChange={(e) => setPageRange(e.target.value)}
                    placeholder="例如: 1, 3-5, 8"
                    className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-2 focus:ring-indigo-500 font-mono text-sm shadow-inner"
                  />
                  <p className="text-[10px] text-slate-400">提示: 使用逗号分隔单个页码，使用连字符表示范围（如 2-5）。</p>
                </div>

                <button 
                  onClick={splitPdf}
                  disabled={processing || !pageRange}
                  className="w-full py-4 bg-indigo-600 text-white rounded-2xl font-bold hover:bg-indigo-700 shadow-lg disabled:opacity-50 transition-all flex items-center justify-center gap-2"
                >
                  {processing ? <i className="fas fa-spinner fa-spin"></i> : null}
                  {processing ? '正在提取页面...' : '确认拆分并下载'}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'image2pdf' && (
        <div className="bg-white p-8 rounded-2xl shadow-sm border text-center">
            <i className="fas fa-images text-4xl text-slate-300 mb-4"></i>
            <h3 className="text-xl font-bold mb-2">批量图片转 PDF</h3>
            <p className="text-sm text-slate-500 mb-6">选择多张图片，我们将自动按比例转换为 PDF 文档。</p>
            <input type="file" multiple accept="image/*" onChange={imagesToPdf} className="block w-full text-sm text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100 cursor-pointer" />
            {processing && <p className="mt-4 text-indigo-600 font-bold animate-pulse">处理中，请稍候...</p>}
        </div>
      )}
    </div>
  );
};

export default PDFToolbox;
