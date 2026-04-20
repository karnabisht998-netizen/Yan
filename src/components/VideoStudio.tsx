import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Play, Loader2, Video, Send, Settings2, Plus, Sparkles, Film, ChevronRight, CheckCircle2, AlertCircle, Clock, Volume2, Mic } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { Textarea } from '../components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { Badge } from '../components/ui/badge';
import { Skeleton } from '../components/ui/skeleton';
import { ScrollArea } from '../components/ui/scroll-area';
import { Separator } from '../components/ui/separator';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '../components/ui/tooltip';
import { toast } from 'sonner';
import { generateScript, generateVideo, checkVideoStatus, generateNarration } from '../lib/gemini';
import { VideoProject, Scene, AspectRatio, Resolution, VideoStyle, NarrationVoice } from '../types';
import { Slider } from '../components/ui/slider';

export default function VideoStudio() {
  const [topic, setTopic] = useState('');
  const [selectedStyle, setSelectedStyle] = useState<VideoStyle>('cinematic');
  const [selectedAspectRatio, setSelectedAspectRatio] = useState<AspectRatio>('16:9');
  const [selectedVoice, setSelectedVoice] = useState<NarrationVoice>('Kore');
  const [targetDuration, setTargetDuration] = useState(10);
  const [isGeneratingScript, setIsGeneratingScript] = useState(false);
  const [project, setProject] = useState<VideoProject | null>(null);
  const [activeSceneId, setActiveSceneId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState('script');
  const [isGeneratingAudio, setIsGeneratingAudio] = useState<Record<string, boolean>>({});

  const handleCreateProject = async () => {
    if (!topic.trim()) return;
    setIsGeneratingScript(true);
    try {
      const data = await generateScript(topic, selectedStyle, targetDuration);
      const newProject: VideoProject = {
        id: crypto.randomUUID(),
        title: data.title,
        originalTopic: topic,
        script: data.script,
        scenes: data.scenes,
        aspectRatio: selectedAspectRatio,
        resolution: '1080p',
        style: selectedStyle,
        voice: selectedVoice,
        targetDuration: targetDuration,
        createdAt: Date.now(),
      };
      setProject(newProject);
      setActiveSceneId(newProject.scenes[0].id);
      toast.success("Project created! Scenes generated.");
    } catch (error) {
      console.error(error);
      toast.error("Failed to generate script. Please try again.");
    } finally {
      setIsGeneratingScript(false);
    }
  };

  const handleGenerateAudio = async (sceneId: string) => {
    if (!project) return;
    const scene = project.scenes.find(s => s.id === sceneId);
    if (!scene) return;

    setIsGeneratingAudio(prev => ({ ...prev, [sceneId]: true }));
    try {
      const audioUrl = await generateNarration(scene.narration, project.voice);
      setProject(prev => {
        if (!prev) return prev;
        return {
          ...prev,
          scenes: prev.scenes.map(s => s.id === sceneId ? { ...s, audioUrl } : s)
        };
      });
      toast.success(`Narration ready for ${scene.title}`);
    } catch (error) {
      console.error(error);
      toast.error(`Failed to generate narration for ${scene.title}`);
    } finally {
      setIsGeneratingAudio(prev => ({ ...prev, [sceneId]: false }));
    }
  };


  const handleGenerateScene = async (sceneId: string) => {
    if (!project) return;
    
    setProject(prev => {
      if (!prev) return prev;
      return {
        ...prev,
        scenes: prev.scenes.map(s => s.id === sceneId ? { ...s, status: 'generating' as const } : s)
      };
    });

    const scene = project.scenes.find(s => s.id === sceneId);
    if (!scene) return;

    try {
      const { operationName } = await generateVideo(scene.visualPrompt, project.aspectRatio, project.resolution, scene.duration);
      pollVideoStatus(sceneId, operationName);
      toast.info(`Generating video for ${scene.title}...`);
    } catch (error) {
      console.error(error);
      setProject(prev => {
        if (!prev) return prev;
        return {
          ...prev,
          scenes: prev.scenes.map(s => s.id === sceneId ? { ...s, status: 'failed' as const } : s)
        };
      });
      toast.error(`Video generation failed for ${scene.title}`);
    }
  };

  const pollVideoStatus = async (sceneId: string, operationName: string) => {
    const interval = setInterval(async () => {
      try {
        const status = await checkVideoStatus(operationName);
        if (status.done) {
          clearInterval(interval);
          setProject(prev => {
            if (!prev) return prev;
            return {
              ...prev,
              scenes: prev.scenes.map(s => 
                s.id === sceneId 
                  ? { 
                      ...s, 
                      status: status.error ? 'failed' : 'completed', 
                      videoUrl: status.videoUrl 
                    } 
                  : s
              )
            };
          });
          if (status.error) {
            toast.error(`Error: ${status.error}`);
          } else {
            toast.success(`Scene ready!`);
          }
        }
      } catch (error) {
        clearInterval(interval);
        console.error(error);
      }
    }, 5000); // Poll every 5s
  };

  const activeScene = project?.scenes.find(s => s.id === activeSceneId);

  if (!project) {
    return (
      <div className="relative flex flex-col items-center justify-center min-h-screen p-4 text-center overflow-hidden">
        {/* Goku Background Decal */}
        <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden">
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[120%] h-[120%] opacity-15 grayscale brightness-50">
             <img 
               src="https://images.unsplash.com/photo-1620336655055-1886044d36bd?auto=format&fit=crop&q=80&w=1400" 
               alt="Aura" 
               className="w-full h-full object-cover"
               referrerPolicy="no-referrer"
             />
          </div>
          <div className="absolute -right-20 bottom-0 w-[600px] h-screen opacity-20 hidden lg:block">
            <img 
              src="https://picsum.photos/seed/goku/800/1200" 
              alt="Goku" 
              className="w-full h-full object-contain object-bottom"
              referrerPolicy="no-referrer"
            />
          </div>
          <div className="absolute inset-0 bg-gradient-to-t from-[#050505] via-transparent to-[#050505]/50" />
        </div>

        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative z-10 max-w-4xl w-full space-y-12 backdrop-blur-sm bg-black/20 p-12 border border-white/5"
        >
          <div className="flex flex-col items-center mb-10">
            <div className="text-5xl font-serif italic tracking-tighter text-orange-500">Goku<span className="not-italic font-sans text-[10px] tracking-[0.4em] ml-3 text-white opacity-40 uppercase">Video Studio</span></div>
            <div className="w-24 h-1 bg-orange-500 mt-4 glow-orange animate-pulse" />
          </div>
          
          <h1 className="text-8xl editorial-title text-white mb-8 border-b border-white/10 pb-12 leading-tight">
            The Saiyan <span className="text-yellow-500 italic">Visionary</span>
          </h1>
          <p className="editorial-label text-sm mb-10 normal-case tracking-normal">
            Turn your vision into cinematic reality. Enter a topic, and our AI will script and render high-quality videos for you.
          </p>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 text-left mb-12">
            <section className="space-y-6">
              <h3 className="editorial-label">Visual Aesthetic</h3>
              <div className="grid grid-cols-2 gap-2">
                {(['cinematic', 'cartoonish', 'anime', 'vintage', 'abstract', 'cyberpunk', 'noir'] as VideoStyle[]).map((style) => (
                  <button
                    key={style}
                    onClick={() => setSelectedStyle(style)}
                    className={`px-4 py-3 text-[9px] uppercase tracking-widest border transition-all rounded-sm ${
                      selectedStyle === style 
                        ? 'border-orange-500 bg-orange-500/10 text-orange-500 font-bold' 
                        : 'border-white/10 text-white/40 hover:border-white/30'
                    }`}
                  >
                    {style}
                  </button>
                ))}
              </div>
            </section>

            <section className="space-y-6">
               <h3 className="editorial-label">Geometry</h3>
               <div className="grid grid-cols-3 gap-2">
                {(['16:9', '9:16', '1:1'] as AspectRatio[]).map((ratio) => (
                  <button
                    key={ratio}
                    onClick={() => setSelectedAspectRatio(ratio)}
                    className={`px-2 py-4 flex flex-col items-center gap-3 text-[9px] border transition-all rounded-sm ${
                      selectedAspectRatio === ratio 
                        ? 'border-orange-500 bg-orange-500/10 text-orange-500 font-bold' 
                        : 'border-white/10 text-white/40 hover:border-white/30'
                    }`}
                  >
                    <div className={`border-2 border-current opacity-40 ${
                        ratio === '16:9' ? 'w-6 h-3.5' : ratio === '9:16' ? 'w-3.5 h-6' : 'w-5 h-5'
                    }`} />
                    <span className="uppercase tracking-widest">{ratio}</span>
                  </button>
                ))}
              </div>
            </section>

            <section className="space-y-6">
               <h3 className="editorial-label">Narrator Voice</h3>
               <div className="grid grid-cols-2 gap-2">
                {(['Puck', 'Charon', 'Kore', 'Fenrir', 'Zephyr'] as NarrationVoice[]).map((voice) => (
                  <button
                    key={voice}
                    onClick={() => setSelectedVoice(voice)}
                    className={`px-3 py-3 flex items-center gap-2 text-[9px] border transition-all rounded-sm ${
                      selectedVoice === voice 
                        ? 'border-orange-500 bg-orange-500/10 text-orange-500 font-bold' 
                        : 'border-white/10 text-white/40 hover:border-white/30'
                    }`}
                  >
                    <Volume2 className="w-3 h-3 opacity-40" />
                    <span className="uppercase tracking-widest">{voice}</span>
                  </button>
                ))}
              </div>
            </section>

            <section className="space-y-6">
              <div className="flex justify-between items-end">
                <h3 className="editorial-label">Pacing</h3>
                <span className="font-mono text-xs text-orange-500">{targetDuration}S</span>
              </div>
              <div className="pt-4 px-1">
                <Slider 
                  value={[targetDuration]} 
                  onValueChange={(val) => setTargetDuration(val[0])}
                  min={5}
                  max={60}
                  step={1}
                  className="[&_[role=slider]]:bg-orange-500 [&_[role=slider]]:border-orange-500"
                />
              </div>
              <div className="flex justify-between text-[8px] font-mono text-white/20 uppercase tracking-tighter">
                <span>05S</span>
                <span>60S</span>
              </div>
              <p className="text-[10px] text-white/30 font-sans italic leading-relaxed">
                Controls the depth of narrative and visual synthesis.
              </p>
            </section>
          </div>
          
          <div className="relative group">
            <Textarea
              placeholder="Describe the scene sequence..."
              className="min-h-[160px] bg-white/5 border border-white/10 focus:border-orange-500/50 rounded-sm text-sm p-6 resize-none leading-relaxed text-white/80 outline-none"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
            />
            <Button 
              size="lg"
              disabled={isGeneratingScript || !topic.trim()}
              onClick={handleCreateProject}
              className="absolute bottom-6 right-6 bg-white text-black hover:bg-orange-500 hover:text-white font-bold uppercase tracking-[0.3em] text-[11px] h-12 px-8 transition-colors"
            >
              {isGeneratingScript ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Generating Studio
                </>
              ) : (
                <>
                  <Send className="mr-2 h-4 w-4" />
                  Open Studio
                </>
              )}
            </Button>
          </div>
          
          <div className="grid grid-cols-3 gap-4 pt-12 opacity-50 transition-all duration-500">
            <div className="p-4 border-r border-white/10 flex flex-col items-center">
              <Film className="mb-2 text-white/40" />
              <span className="editorial-label">Cinematic</span>
            </div>
            <div className="p-4 border-x border-white/10 flex flex-col items-center">
              <Video className="mb-2 text-white/40" />
              <span className="editorial-label">4K Ready</span>
            </div>
            <div className="p-4 border-l border-white/10 flex flex-col items-center">
              <Clock className="mb-2 text-white/40" />
              <span className="editorial-label">Fast Render</span>
            </div>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="flex h-screen overflow-hidden bg-studio-bg">
      {/* Sidebar: Scene List */}
      <div className="w-[320px] border-r border-white/10 flex flex-col pt-8 bg-studio-bg">
        <div className="px-8 mb-8 flex justify-between items-center">
          <h2 className="editorial-label">Project Scenes</h2>
          <Button variant="ghost" size="icon" onClick={() => setProject(null)} className="h-4 w-4 text-white/40">
            <ChevronRight className="w-3 h-3 rotate-180" />
          </Button>
        </div>
        <ScrollArea className="flex-1 px-4">
          <div className="space-y-2">
            {project.scenes.map((scene, index) => (
              <button
                key={scene.id}
                onClick={() => setActiveSceneId(scene.id)}
                className={`w-full text-left p-4 rounded-sm transition-all flex items-start gap-4 group border ${
                  activeSceneId === scene.id 
                    ? 'bg-orange-500/10 border-orange-500' 
                    : 'hover:bg-white/5 border-transparent'
                }`}
              >
                <div className={`mt-1 font-mono text-[9px] ${
                  activeSceneId === scene.id ? 'text-orange-500' : 'text-white/20'
                }`}>
                  {String(index + 1).padStart(2, '0')}
                </div>
                <div className="flex-1 min-w-0">
                  <div className={`font-serif italic text-base transition-colors ${
                    activeSceneId === scene.id ? 'text-white' : 'text-white/60 group-hover:text-white'
                  }`}>
                    {scene.title}
                  </div>
                  <div className="flex items-center gap-2 mt-1">
                    {scene.status === 'completed' ? (
                      <div className="text-[8px] bg-orange-500 px-1 font-bold text-black uppercase">READY</div>
                    ) : scene.status === 'generating' ? (
                        <div className="flex items-center gap-1">
                            <Loader2 className="w-2 h-2 animate-spin text-orange-500" />
                            <span className="text-[9px] text-orange-500 uppercase font-bold tracking-widest">Rendering</span>
                        </div>
                    ) : (
                      <span className="text-[9px] text-white/20 uppercase font-bold tracking-widest">Draft</span>
                    )}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </ScrollArea>
        <div className="p-8 border-t border-white/10">
          <Button variant="outline" className="w-full justify-center border-white/10 text-[10px] uppercase tracking-widest hover:border-white/30 rounded-sm">
            <Plus className="mr-2 h-3 w-3" />
            Add Sequence
          </Button>
        </div>
      </div>

      {/* Main Studio Area */}
      <div className="flex-1 flex flex-col bg-[#080808]">
        {/* Toolbar */}
        <header className="h-20 border-b border-white/10 px-8 flex items-center justify-between">
          <div className="flex items-center gap-10">
            <div className="flex flex-col items-center leading-none">
              <span className="text-xl font-serif italic text-orange-500">Goku</span>
              <span className="text-[7px] tracking-[0.3em] opacity-30 uppercase">Studio</span>
            </div>
            <div className="h-8 w-px bg-white/10" />
            <h1 className="text-3xl editorial-title">{project.title}</h1>
            <div className="flex gap-4">
              <div className="text-right">
                <p className="text-[9px] uppercase tracking-widest text-white/40">Resolution</p>
                <p className="text-xs font-mono">{project.resolution === '4k' ? '4096 × 2160' : project.resolution === '1080p' ? '1920 × 1080' : '1280 × 720'}</p>
              </div>
              <div className="text-right">
                <p className="text-[9px] uppercase tracking-widest text-white/40">Aspect</p>
                <p className="text-xs font-mono">{project.aspectRatio}</p>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" className="text-white/40 hover:text-white">
              <Settings2 className="w-4 h-4" />
            </Button>
            <Button className="bg-white text-black hover:bg-orange-500 hover:text-white font-bold uppercase tracking-[0.2em] text-[10px] px-6 rounded-sm transition-colors">
              Export Video
            </Button>
          </div>
        </header>

        {/* Studio Content */}
        <div className="flex-1 flex overflow-hidden">
          {/* Editor (Left) */}
          <div className="w-[400px] flex flex-col border-r border-white/10">
            <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col">
              <div className="px-8 border-b border-white/10">
                <TabsList className="bg-transparent h-14 gap-8">
                  <TabsTrigger value="script" className="data-[state=active]:bg-transparent data-[state=active]:border-b-2 data-[state=active]:border-orange-500 rounded-none px-0 text-[10px] uppercase tracking-[0.2em] font-medium transition-none">Script</TabsTrigger>
                  <TabsTrigger value="visuals" className="data-[state=active]:bg-transparent data-[state=active]:border-b-2 data-[state=active]:border-orange-500 rounded-none px-0 text-[10px] uppercase tracking-[0.2em] font-medium transition-none">Visuals</TabsTrigger>
                  <TabsTrigger value="audio" className="data-[state=active]:bg-transparent data-[state=active]:border-b-2 data-[state=active]:border-orange-500 rounded-none px-0 text-[10px] uppercase tracking-[0.2em] font-medium transition-none">Audio</TabsTrigger>
                </TabsList>
              </div>
              <ScrollArea className="flex-1 p-8">
                <TabsContent value="script" className="mt-0">
                  <div className="space-y-10">
                    {project.scenes.map((scene, i) => (
                      <div key={scene.id} className={`space-y-4 cursor-pointer transition-all ${activeSceneId === scene.id ? 'opacity-100' : 'opacity-40 hover:opacity-100'}`} onClick={() => setActiveSceneId(scene.id)}>
                        <div className="flex justify-between items-center border-b border-white/5 pb-2">
                          <span className="text-[9px] font-mono text-orange-500">SCENE {String(i+1).padStart(3, '0')}</span>
                          <span className="text-[9px] font-mono text-white/40">{scene.duration}.0S</span>
                        </div>
                        <h3 className="text-xl font-serif italic text-white/90">{scene.title}</h3>
                        <p className="text-sm text-white/60 leading-relaxed font-sans italic">
                          "{scene.description}"
                        </p>
                      </div>
                    ))}
                  </div>
                </TabsContent>
                <TabsContent value="visuals" className="mt-0">
                  <div className="space-y-8">
                    {activeScene && (
                      <div className="space-y-6">
                        <div className="space-y-1">
                          <h3 className="editorial-label">Director's Prompt</h3>
                          <p className="text-[9px] text-white/20 italic">Cinematic AI Instructions</p>
                        </div>
                        <Textarea 
                          value={activeScene.visualPrompt}
                          className="min-h-[220px] bg-white/5 border border-white/10 rounded-sm text-sm p-4 leading-relaxed text-white/80 focus:border-orange-500/50 outline-none resize-none"
                          readOnly
                        />
                        <div className="grid grid-cols-1 gap-6">
                           <div>
                             <h4 className="editorial-label mb-4 underline decoration-white/10 underline-offset-8">Cinematography Config</h4>
                             <div className="space-y-4">
                                <div className="flex justify-between items-center">
                                  <span className="text-[10px] text-white/40 uppercase tracking-widest">Lens Profile</span>
                                  <span className="text-[10px] font-mono">ANAMORPHIC 35MM</span>
                                </div>
                                <div className="flex justify-between items-center">
                                  <span className="text-[10px] text-white/40 uppercase tracking-widest">Lighting Mode</span>
                                  <span className="text-[10px] font-mono">NATURAL GOLDEN</span>
                                </div>
                                <div className="flex justify-between items-center">
                                  <span className="text-[10px] text-white/40 uppercase tracking-widest">Film Stock</span>
                                  <span className="text-[10px] font-mono">KODAK 5219</span>
                                </div>
                                <div className="pt-6">
                                  <img 
                                    src="https://picsum.photos/seed/saiyan/400/200" 
                                    alt="Saiyan Spirit" 
                                    className="w-full h-24 object-cover opacity-30 grayscale hover:opacity-100 transition-opacity rounded-sm"
                                    referrerPolicy="no-referrer"
                                  />
                                </div>
                             </div>
                           </div>
                        </div>
                      </div>
                    )}
                  </div>
                </TabsContent>
                <TabsContent value="audio" className="mt-0">
                  <div className="space-y-10">
                    <div className="p-6 border border-white/10 rounded-sm bg-white/5 space-y-4">
                      <div className="flex items-center gap-3">
                        <Mic className="w-4 h-4 text-orange-500" />
                        <h4 className="editorial-label text-white">Voice Profile: {project.voice}</h4>
                      </div>
                      <p className="text-[10px] text-white/40 italic">Global narration style for this project.</p>
                    </div>
                    {project.scenes.map((scene, i) => (
                      <div key={scene.id} className={`space-y-4 cursor-pointer transition-all ${activeSceneId === scene.id ? 'opacity-100' : 'opacity-40 hover:opacity-100'}`} onClick={() => setActiveSceneId(scene.id)}>
                        <div className="flex justify-between items-center border-b border-white/5 pb-2">
                          <span className="text-[9px] font-mono text-orange-500">VOICEOVER {String(i+1).padStart(3, '0')}</span>
                          {scene.audioUrl && (
                            <Badge variant="outline" className="text-[8px] border-orange-500/50 text-orange-500">READY</Badge>
                          )}
                        </div>
                        <p className="text-sm text-white/80 leading-relaxed font-sans italic">
                          "{scene.narration}"
                        </p>
                        <div className="flex items-center gap-4">
                          <Button 
                            variant="outline" 
                            size="sm" 
                            disabled={isGeneratingAudio[scene.id]}
                            onClick={(e) => { e.stopPropagation(); handleGenerateAudio(scene.id); }}
                            className="bg-transparent border-white/10 text-[9px] uppercase tracking-widest font-bold h-8 px-4 rounded-sm hover:bg-orange-500 hover:text-white"
                          >
                            {isGeneratingAudio[scene.id] ? (
                              <><Loader2 className="w-3 h-3 animate-spin mr-2" />Generating</>
                            ) : scene.audioUrl ? "Regenerate Audio" : "Record Narration"}
                          </Button>
                          {scene.audioUrl && (
                            <audio src={scene.audioUrl} controls className="h-8 max-w-[200px] invert grayscale brightness-200" />
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </TabsContent>
              </ScrollArea>
            </Tabs>
          </div>

          {/* Preview (Center/Right) */}
          <div className="flex-1 flex flex-col p-12 overflow-hidden">
            <div className="flex justify-between items-end mb-8">
              <div className="space-y-2">
                <p className="text-[10px] font-mono text-orange-500 uppercase tracking-[0.2em]">Current Scene View</p>
                <h2 className="text-5xl editorial-title">{activeScene?.title || "Sequence Title"}</h2>
              </div>
              {activeScene && (
                <div className="text-right">
                  <p className="text-[9px] uppercase tracking-widest text-white/40">Status</p>
                  <p className={`text-xs font-mono ${activeScene.status === 'completed' ? 'text-orange-500' : 'text-white'}`}>{activeScene.status.toUpperCase()}</p>
                </div>
              )}
            </div>

            {/* Video Frame */}
            <div className="relative flex-1 bg-gradient-to-tr from-[#111] to-[#1a1a1a] border border-white/5 overflow-hidden flex items-center justify-center">
              <AnimatePresence mode="wait">
                {activeScene?.videoUrl ? (
                  <motion.video 
                    key={activeScene.id}
                    src={activeScene.videoUrl} 
                    className="w-full h-full object-cover"
                    controls
                    autoPlay
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                  />
                ) : activeScene?.status === 'generating' ? (
                  <div className="w-full h-full flex flex-col items-center justify-center space-y-6">
                    <Loader2 className="w-10 h-10 animate-spin text-orange-500" />
                    <p className="editorial-label animate-pulse">Rendering sequence in the cloud...</p>
                  </div>
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center bg-zinc-900/30">
                    <div className="w-64 h-96 bg-black shadow-2xl transform rotate-1 skew-x-1 border border-white/10 flex flex-col items-center justify-center">
                        <Film className="w-8 h-8 text-white/10 mb-4" />
                        <p className="text-[10px] tracking-[0.3em] font-bold text-white/20 uppercase">No Render</p>
                    </div>
                  </div>
                )}
              </AnimatePresence>
              
              {activeScene?.status === 'draft' && (
                <div className="absolute inset-0 bg-black/60 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity">
                  <Button onClick={() => handleGenerateScene(activeScene.id)} className="bg-white text-black hover:bg-orange-500 hover:text-white font-bold uppercase tracking-[0.4em] text-[12px] h-14 px-12 rounded-sm transition-all scale-110">
                    Render Frame
                  </Button>
                </div>
              )}

              {/* Overlays */}
              <div className="absolute top-6 left-6 text-[9px] font-mono text-white/20 uppercase tracking-tighter">
                REC • {project.resolution.toUpperCase()} • LOG-3
              </div>
              
              {activeScene?.videoUrl && (
                <div className="absolute bottom-8 left-8 flex items-center gap-8">
                  <div className="w-10 h-10 rounded-full border border-white/20 flex items-center justify-center hover:bg-white hover:text-black transition-all cursor-pointer">
                    <Play className="w-3 h-3 fill-current ml-0.5" />
                  </div>
                  <div className="h-[1px] w-64 bg-white/10 relative">
                    <div className="absolute h-full w-[45%] bg-orange-500 shadow-[0_0_8px_rgba(249,115,22,0.5)]"></div>
                  </div>
                  <span className="text-[10px] font-mono text-white/30">03:42 / 08:00</span>
                </div>
              )}
            </div>

            {/* Final Action */}
            <div className="mt-8 flex justify-between items-center bg-white/5 border border-white/10 p-4 rounded-sm">
                <div className="flex gap-6">
                    <div className="space-y-1">
                        <p className="text-[8px] uppercase tracking-widest text-white/30">Duration</p>
                        <p className="text-[10px] font-mono">08.0S</p>
                    </div>
                    <Separator orientation="vertical" className="h-8 bg-white/10" />
                    <div className="space-y-1">
                        <p className="text-[8px] uppercase tracking-widest text-white/30">Frames</p>
                        <p className="text-[10px] font-mono">192 FPS</p>
                    </div>
                </div>
                <Button 
                   disabled={!activeScene || activeScene.status === 'generating'} 
                   onClick={() => activeScene && handleGenerateScene(activeScene.id)}
                   className={`bg-white text-black hover:bg-orange-500 hover:text-white font-bold uppercase tracking-[0.3em] text-[10px] h-12 px-10 rounded-sm transition-colors ${activeScene?.status === 'generating' ? 'opacity-50' : ''}`}
                 >
                   {activeScene?.status === 'generating' ? 'Rendering...' : 'Render Now'}
                 </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
