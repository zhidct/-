
import React, { useState, useRef, useEffect } from 'react';
import { getLyricsByAI } from '../services/gemini';

interface MusicTags {
  title: string;
  artist: string;
  album: string;
  year: string;
  coverUrl: string | null;
  filename: string;
}

interface LrcLine {
  time: number; // 毫秒
  text: string;
}

const MusicToolbox: React.FC = () => {
  const [activeMode, setActiveMode] = useState<'lrc' | 'tags'>('lrc');
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [tags, setTags] = useState<MusicTags>({
    title: '',
    artist: '',
    album: '',
    year: '',
    coverUrl: null,
    filename: ''
  });
  const [loadingTags, setLoadingTags] = useState(false);
  const [isAiProcessing, setIsAiProcessing] = useState(false);
  const [isOnline, setIsOnline] = useState(navigator.onLine);

  const [rawLyrics, setRawLyrics] = useState('');
  const [syncedLines, setSyncedLines] = useState<LrcLine[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0); 
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const audioRef = useRef<HTMLAudioElement>(null);

  useEffect(() => {
    const updateOnlineStatus = () => setIsOnline(navigator.onLine);
    window.addEventListener('online', updateOnlineStatus);
    window.addEventListener('offline', updateOnlineStatus);
    return () => {
      window.removeEventListener('online', updateOnlineStatus);
      window.removeEventListener('offline', updateOnlineStatus);
    };
  }, []);

  const handleAudioLoad = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (audioUrl) URL.revokeObjectURL(audioUrl);
      setAudioUrl(URL.createObjectURL(file));
      setTags(prev => ({ ...prev, filename: file.name }));
      readMetadata(file);
      setSyncedLines([]);
      setCurrentIndex(0);
    }
  };

  const readMetadata = (file: File) => {
    setLoadingTags(true);
    const jsmediatags = (window as any).jsmediatags;
    
    if (!jsmediatags) {
      console.error("jsmediatags library not loaded");
      setLoadingTags(false);
      setTags(prev => ({ ...prev, title: file.name.replace(/\.[^/.]+$/, "") }));
      return;
    }

    try {
      new jsmediatags.Reader(file)
        .setTagsToRead(["title", "artist", "album", "year", "picture"])
        .read({
          onSuccess: (tag: any) => {
            const { title, artist, album, year, picture } = tag.tags;
            let coverUrl = null;
            if (picture) {
              const { data, format } = picture;
              let base64String = "";
              for (let i = 0; i < data.length; i++) {
                base64String += String.fromCharCode(data[i]);
              }
              coverUrl = `data:${format};base64,${window.btoa(base64String)}`;
            }
            setTags(prev => ({
              ...prev,
              title: title || file.name.replace(/\.[^/.]+$/, ""),
              artist: artist || '未知艺术家',
              album: album || '',
              year: year || '',
              coverUrl: coverUrl
            }));
            setLoadingTags(false);
          },
          onError: (error: any) => {
            setLoadingTags(false);
            setTags(prev => ({ ...prev, title: file.name.replace(/\.[^/.]+$/, "") }));
          }
        });
    } catch (err) {
      setLoadingTags(false);
    }
  };

  const handleAiRecognize = async () => {
    if (!isOnline) return;
    setIsAiProcessing(true);
    try {
      const lyrics = await getLyricsByAI(tags.title, tags.artist, tags.filename);
      if (lyrics) {
        setRawLyrics(lyrics);
        setSyncedLines([]);
        setCurrentIndex(0);
      } else {
        alert("AI 未能识别到歌词，请尝试手动输入。");
      }
    } catch (err) {
      alert("AI 识别失败，请检查网络或 API 配置。");
    } finally {
      setIsAiProcessing(false);
    }
  };

  const handleSync = () => {
    if (!audioRef.current || !rawLyrics) return;
    const lines = rawLyrics.split('\n').filter(l => l.trim() !== '');
    if (currentIndex >= lines.length) return;
    const time = audioRef.current.currentTime * 1000; 
    const newLine: LrcLine = { time, text: lines[currentIndex] };
    setSyncedLines(prev => [...prev, newLine]);
    setCurrentIndex(prev => prev + 1);
  };

  const formatLrcTime = (ms: number) => {
    const totalSeconds = ms / 1000;
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = (totalSeconds % 60).toFixed(2);
    return `[${minutes.toString().padStart(2, '0')}:${seconds.padStart(5, '0')}]`;
  };

  const exportLrc = () => {
    if (syncedLines.length === 0) return;
    const content = syncedLines.map(line => `${formatLrcTime(line.time)}${line.text}`).join('\n');
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${tags.title || 'lyrics'}.lrc`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 100);
  };

  const togglePlay = () => {
    if (!audioRef.current) return;
    if (isPlaying) audioRef.current.pause();
    else audioRef.current.play();
    setIsPlaying(!isPlaying);
  };

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    const updateTime = () => setCurrentTime(audio.currentTime);
    audio.addEventListener('timeupdate', updateTime);
    audio.addEventListener('ended', () => setIsPlaying(false));
    return () => {
      audio.removeEventListener('timeupdate', updateTime);
    };
  }, [audioUrl]);

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex bg-white p-1 rounded-xl shadow-sm border w-full md:w-auto">
          <button 
            onClick={() => setActiveMode('lrc')}
            className={`flex-1 md:flex-none px-6 py-2 rounded-lg text-sm font-bold transition-all ${activeMode === 'lrc' ? 'bg-emerald-600 text-white shadow' : 'text-slate-600'}`}
          >
            LRC 歌词制作
          </button>
          <button 
            onClick={() => setActiveMode('tags')}
            className={`flex-1 md:flex-none px-6 py-2 rounded-lg text-sm font-bold transition-all ${activeMode === 'tags' ? 'bg-emerald-600 text-white shadow' : 'text-slate-600'}`}
          >
            元数据查看
          </button>
        </div>
        
        <div className="flex items-center gap-4 w-full md:w-auto justify-end">
          {loadingTags && <i className="fas fa-spinner fa-spin text-emerald-600"></i>}
          <input 
            type="file" 
            onChange={handleAudioLoad} 
            accept="audio/*" 
            className="text-xs text-slate-500 file:bg-emerald-50 file:text-emerald-700 file:border-0 file:rounded-full file:px-4 file:py-2 file:font-bold hover:file:bg-emerald-100 cursor-pointer" 
          />
        </div>
      </div>

      {audioUrl && <audio ref={audioRef} src={audioUrl} className="hidden" />}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {activeMode === 'lrc' ? (
          <>
            <div className="bg-white p-6 md:p-8 rounded-3xl shadow-sm border space-y-6">
              <div className="flex justify-between items-center">
                <h3 className="text-xl font-bold flex items-center gap-2">
                  <i className="fas fa-edit text-emerald-500"></i>
                  输入歌词
                </h3>
                <div className="flex gap-2">
                  <button 
                    onClick={handleAiRecognize}
                    disabled={isAiProcessing || !isOnline || (!tags.title && !tags.filename)}
                    className={`text-xs flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-bold transition-all shadow-sm ${
                        isOnline 
                        ? 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white hover:opacity-90' 
                        : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                    }`}
                    title={isOnline ? 'AI 识别' : '离线状态无法使用 AI'}
                  >
                    {isAiProcessing ? <i className="fas fa-spinner fa-spin"></i> : <i className="fas fa-sparkles"></i>}
                    {isOnline ? 'AI 智能识别' : '联网后可用'}
                  </button>
                  <button 
                    onClick={() => {setRawLyrics(''); setSyncedLines([]); setCurrentIndex(0);}}
                    className="text-xs text-slate-400 hover:text-red-500 p-1.5"
                    title="清空"
                  >
                    <i className="fas fa-trash-alt"></i>
                  </button>
                </div>
              </div>
              
              <div className="relative">
                <textarea 
                  className="w-full h-64 p-4 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-2 focus:ring-emerald-500 text-sm leading-relaxed font-mono resize-none shadow-inner"
                  placeholder={isOnline ? "在此处粘贴纯文本歌词，或点击上方 AI 智能识别..." : "离线模式：请在此处粘贴纯文本歌词..."}
                  value={rawLyrics}
                  onChange={(e) => {
                    setRawLyrics(e.target.value);
                    setSyncedLines([]);
                    setCurrentIndex(0);
                  }}
                  disabled={syncedLines.length > 0}
                />
                {isAiProcessing && (
                  <div className="absolute inset-0 bg-white/60 backdrop-blur-[1px] flex items-center justify-center rounded-2xl">
                    <div className="flex flex-col items-center gap-3">
                      <div className="relative w-12 h-12">
                        <div className="absolute inset-0 rounded-full border-4 border-indigo-100 border-t-indigo-600 animate-spin"></div>
                      </div>
                      <span className="text-xs font-bold text-indigo-600 animate-pulse">AI 正在云端检索歌词...</span>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex flex-col gap-4">
                 <div className="flex items-center justify-between bg-slate-50 p-4 rounded-2xl border">
                    <div className="flex items-center gap-4">
                       <button 
                         onClick={togglePlay}
                         disabled={!audioUrl}
                         className="w-12 h-12 bg-emerald-600 text-white rounded-full flex items-center justify-center hover:bg-emerald-700 disabled:opacity-50 transition-colors shadow-lg active:scale-95"
                       >
                         <i className={`fas ${isPlaying ? 'fa-pause' : 'fa-play'}`}></i>
                       </button>
                       <div>
                         <p className="text-xs font-bold text-slate-400">播放时间</p>
                         <p className="text-sm font-mono text-slate-700">
                           {Math.floor(currentTime / 60)}:{(currentTime % 60).toFixed(2).padStart(5, '0')}
                         </p>
                       </div>
                    </div>
                    <button 
                      onClick={handleSync}
                      disabled={!isPlaying || !rawLyrics || currentIndex >= rawLyrics.split('\n').filter(l => l.trim() !== '').length}
                      className="px-8 py-3 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700 disabled:opacity-50 shadow-lg active:scale-95 transition-all"
                    >
                      <i className="fas fa-stopwatch mr-2"></i>
                      打点同步
                    </button>
                 </div>
              </div>
            </div>
            
            <div className="bg-slate-900 p-8 rounded-3xl shadow-xl flex flex-col gap-6 min-h-[500px]">
               <div className="flex items-center gap-4">
                  <div className="w-16 h-16 bg-slate-800 rounded-xl flex items-center justify-center text-slate-600 overflow-hidden shadow-inner">
                     {tags.coverUrl ? (
                       <img src={tags.coverUrl} alt="Cover" className="w-full h-full object-cover" />
                     ) : (
                       <i className={`fas fa-compact-disc ${isPlaying ? 'fa-spin' : ''} text-3xl text-slate-500`}></i>
                     )}
                  </div>
                  <div className="overflow-hidden">
                    <h4 className="text-white font-bold truncate max-w-[200px]">{tags.title || '未加载音频'}</h4>
                    <p className="text-slate-400 text-xs truncate">{tags.artist || '未知艺术家'}</p>
                  </div>
               </div>
               
               <div className="flex-1 bg-slate-800/50 rounded-2xl p-6 overflow-y-auto border border-slate-700/50 font-mono text-sm custom-scrollbar">
                  <div className="flex items-center justify-between mb-4 border-b border-slate-700 pb-2">
                     <span className="text-emerald-400 text-xs flex items-center gap-2">
                        <i className="fas fa-file-alt"></i> LRC 预览
                     </span>
                     <span className="text-slate-500 text-[10px]">{syncedLines.length} 行已同步</span>
                  </div>
                  <div className="space-y-2">
                    {syncedLines.length === 0 && (
                      <div className="flex flex-col items-center justify-center h-40 text-slate-600 gap-2">
                        <i className="fas fa-terminal text-2xl opacity-20"></i>
                        <p className="text-xs italic">等待同步点位...</p>
                      </div>
                    )}
                    {syncedLines.map((line, idx) => (
                      <div key={idx} className="flex gap-3 animate-in slide-in-from-bottom-1 group">
                        <span className="text-indigo-400 whitespace-nowrap opacity-60 group-hover:opacity-100 transition-opacity">{formatLrcTime(line.time)}</span>
                        <span className="text-slate-300 group-hover:text-white transition-colors">{line.text}</span>
                      </div>
                    ))}
                  </div>
               </div>
               
               <button 
                 onClick={exportLrc}
                 disabled={syncedLines.length === 0}
                 className="w-full py-4 bg-white/10 text-white border border-white/20 rounded-2xl font-bold hover:bg-white/20 disabled:opacity-30 transition-all flex items-center justify-center gap-2 shadow-inner"
               >
                 <i className="fas fa-file-download"></i>
                 导出 .LRC 歌词文件
               </button>
            </div>
          </>
        ) : (
          <div className="lg:col-span-2 bg-white p-8 rounded-3xl shadow-sm border max-w-2xl mx-auto w-full">
             <h3 className="text-xl font-bold mb-8 flex items-center gap-2">
                <i className="fas fa-tags text-emerald-500"></i>
                音频元数据解析
             </h3>
             <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-6">
                   <div className="aspect-square bg-slate-50 border-2 border-dashed border-slate-200 rounded-2xl flex flex-col items-center justify-center text-slate-400 overflow-hidden shadow-inner relative group">
                      {tags.coverUrl ? (
                        <img src={tags.coverUrl} alt="Album Cover" className="w-full h-full object-cover transition-transform group-hover:scale-105" />
                      ) : (
                        <i className="fas fa-image text-3xl mb-2"></i>
                      )}
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                         <span className="text-white text-xs font-bold px-3 py-1 border border-white rounded-full">内嵌封面</span>
                      </div>
                   </div>
                </div>
                <div className="space-y-4">
                   {[
                     { label: '歌曲标题', field: 'title', icon: 'fa-music' },
                     { label: '艺术家', field: 'artist', icon: 'fa-user' },
                     { label: '专辑名称', field: 'album', icon: 'fa-compact-disc' },
                     { label: '发行年份', field: 'year', icon: 'fa-calendar' },
                   ].map(item => (
                     <div key={item.field} className="space-y-1">
                        <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                          <i className={`fas ${item.icon}`}></i>
                          {item.label}
                        </label>
                        <input 
                          type="text" 
                          readOnly
                          value={(tags as any)[item.field]}
                          className="w-full p-3 bg-slate-50 border border-slate-100 rounded-xl outline-none text-sm text-slate-700 shadow-sm" 
                        />
                     </div>
                   ))}
                </div>
             </div>
          </div>
        )}
      </div>
      <style>{`
        .custom-scrollbar::-webkit-scrollbar { width: 4px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: rgba(255, 255, 255, 0.05); }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(255, 255, 255, 0.2); border-radius: 10px; }
      `}</style>
    </div>
  );
};

export default MusicToolbox;
