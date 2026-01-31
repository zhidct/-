
export enum ToolCategory {
  PDF = 'PDF',
  IMAGE = 'IMAGE',
  MINDMAP = 'MINDMAP',
  MUSIC = 'MUSIC'
}

export interface PDFFile {
  id: string;
  file: File;
  name: string;
  size: number;
}

export interface ImageFile {
  id: string;
  file: File;
  previewUrl: string;
  width?: number;
  height?: number;
}

export interface MindMapData {
  text: string;
  mermaidCode: string;
}

export interface MindMapTemplate {
  id: string;
  name: string;
  icon: string;
  description: string;
  code: string;
}

export interface AudioMetadata {
  title: string;
  artist: string;
  album: string;
  cover?: string;
}

export interface LrcLine {
  time: number;
  text: string;
}
