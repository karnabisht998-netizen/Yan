export type AspectRatio = '16:9' | '9:16' | '1:1';
export type Resolution = '720p' | '1080p' | '4k';
export type VideoStyle = 'cinematic' | 'cartoonish' | 'vintage' | 'abstract' | 'cyberpunk' | 'noir' | 'anime';
export type NarrationVoice = 'Puck' | 'Charon' | 'Kore' | 'Fenrir' | 'Zephyr';

export interface Scene {
  id: string;
  title: string;
  description: string;
  narration: string;
  visualPrompt: string;
  duration: number; // in seconds
  status: 'draft' | 'generating' | 'completed' | 'failed';
  videoUrl?: string;
  audioUrl?: string;
  thumbnailUrl?: string;
}

export interface VideoProject {
  id: string;
  title: string;
  originalTopic: string;
  script: string;
  scenes: Scene[];
  aspectRatio: AspectRatio;
  resolution: Resolution;
  style: VideoStyle;
  voice: NarrationVoice;
  targetDuration: number; // Target duration for each scene/clip
  createdAt: number;
}

export interface VideoErrorInfo {
  error: string;
  code?: string;
}
