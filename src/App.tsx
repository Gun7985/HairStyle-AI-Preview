import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Camera, 
  Upload, 
  Sparkles, 
  ChevronRight, 
  RotateCcw, 
  Check, 
  Info,
  User,
  Scissors,
  Image as ImageIcon,
  Loader2,
  ArrowLeft,
  Palette,
  Download,
  RefreshCw,
  X,
  Bookmark,
  BookmarkCheck,
  Trash2,
  Share2,
  Pipette,
  Bell,
  CheckCircle2
} from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { analyzeFaceShape, applyHairstyle, changeHairColor, type AnalysisResult, type HairstyleRecommendation } from './services/geminiService';

declare global {
  interface Window {
    aistudio: {
      hasSelectedApiKey: () => Promise<boolean>;
      openSelectKey: () => Promise<void>;
    };
  }
}

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

type Step = 'login' | 'welcome' | 'upload-user' | 'choose-method' | 'upload-hair' | 'analyzing' | 'studio' | 'admin';

const HAIR_COLORS = [
  { name: '자연스러운 블랙', value: 'natural black', hex: '#1A1A1A' },
  { name: '다크 브라운', value: 'dark brown', hex: '#3D2B1F' },
  { name: '애쉬 브라운', value: 'ash brown', hex: '#8B7D6B' },
  { name: '밀크티 브라운', value: 'milky tea brown', hex: '#C2A385' },
  { name: '레드 와인', value: 'red wine', hex: '#722F37' },
  { name: '플래티넘 블론드', value: 'platinum blonde', hex: '#E5E4E2' },
  { name: '로즈 골드', value: 'rose gold', hex: '#B76E79' },
  { name: '애쉬 그레이', value: 'ash gray', hex: '#708090' },
  { name: '딥 블루', value: 'deep blue', hex: '#00008B' },
  { name: '카키 브라운', value: 'khaki brown', hex: '#4B5320' },
  { name: '오렌지 브라운', value: 'orange brown', hex: '#D2691E' },
  { name: '바이올렛', value: 'violet', hex: '#8A2BE2' },
  { name: '체리 레드', value: 'cherry red', hex: '#990011' },
  { name: '라벤더', value: 'lavender', hex: '#E6E6FA' },
  { name: '민트', value: 'mint', hex: '#98FF98' },
  { name: '샌드 베이지', value: 'sand beige', hex: '#D2B48C' },
  { name: '초코 브라운', value: 'choco brown', hex: '#4B3621' },
  { name: '피치 핑크', value: 'peach pink', hex: '#FFDAB9' },
  { name: '네이비', value: 'navy', hex: '#000080' },
];

export default function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(() => {
    return localStorage.getItem('isLoggedIn') === 'true';
  });
  const [step, setStep] = useState<Step>(isLoggedIn ? 'welcome' : 'login');
  const [isProfessionalMode, setIsProfessionalMode] = useState(false);
  const [userImage, setUserImage] = useState<string | null>(null);
  const [hairImage, setHairImage] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
  const [resultImage, setResultImage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedRecommendation, setSelectedRecommendation] = useState<HairstyleRecommendation | null>(null);
  const [showColorPicker, setShowColorPicker] = useState(false);
  const [showAnalysis, setShowAnalysis] = useState(true);
  const [showComparison, setShowComparison] = useState(false);
  const [activeTab, setActiveTab] = useState<'recommend' | 'stylebook'>('recommend');
  const [keptStyles, setKeptStyles] = useState<HairstyleRecommendation[]>(() => {
    const saved = localStorage.getItem('keptStyles');
    return saved ? JSON.parse(saved) : [];
  });
  const [customColor, setCustomColor] = useState('#B76E79');

  useEffect(() => {
    localStorage.setItem('keptStyles', JSON.stringify(keptStyles));
  }, [keptStyles]);
  const [recommendedTrendy, setRecommendedTrendy] = useState(HAIR_COLORS.slice(0, 5));
  const [isProcessingStyle, setIsProcessingStyle] = useState(false);
  const [isRefreshingRecommendations, setIsRefreshingRecommendations] = useState(false);
  const [notification, setNotification] = useState<string | null>(null);
  const [hasApiKey, setHasApiKey] = useState(false);

  useEffect(() => {
    const checkKey = async () => {
      if (window.aistudio) {
        const hasKey = await window.aistudio.hasSelectedApiKey();
        setHasApiKey(hasKey);
      }
    };
    checkKey();
  }, []);

  const handleOpenKeySelector = async () => {
    if (window.aistudio) {
      await window.aistudio.openSelectKey();
      setHasApiKey(true);
    }
  };

  useEffect(() => {
    if (notification) {
      const timer = setTimeout(() => setNotification(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [notification]);

  const hexToRgb = (hex: string) => {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result ? {
      r: parseInt(result[1], 16),
      g: parseInt(result[2], 16),
      b: parseInt(result[3], 16)
    } : null;
  };

  const getColorDistance = (hex1: string, hex2: string) => {
    const rgb1 = hexToRgb(hex1);
    const rgb2 = hexToRgb(hex2);
    if (!rgb1 || !rgb2) return Infinity;
    return Math.sqrt(
      Math.pow(rgb1.r - rgb2.r, 2) +
      Math.pow(rgb1.g - rgb2.g, 2) +
      Math.pow(rgb1.b - rgb2.b, 2)
    );
  };

  const updateRecommendations = (pickedHex: string) => {
    const sorted = [...HAIR_COLORS].sort((a, b) => 
      getColorDistance(pickedHex, a.hex) - getColorDistance(pickedHex, b.hex)
    );
    setRecommendedTrendy(sorted.slice(0, 5));
  };
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const hairInputRef = useRef<HTMLInputElement>(null);

  const handleUserImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setUserImage(reader.result as string);
        setStep('choose-method');
      };
      reader.readAsDataURL(file);
    }
  };

  const handleCameraCapture = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      setNotification('카메라 권한이 허용되었습니다. 사진을 촬영해주세요.');
      stream.getTracks().forEach(track => track.stop());
    } catch (err) {
      setError('카메라 접근 권한이 거부되었습니다.');
    }
  };

  const handleHairImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setHairImage(reader.result as string);
        processHairstyle(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const startAnalysis = async (useStylebook = false) => {
    if (!userImage) return;
    
    const isRefresh = step === 'studio';
    
    if (isRefresh) {
      setIsRefreshingRecommendations(true);
    } else {
      setLoading(true);
      setStep('analyzing');
    }
    
    setError(null);
    try {
      const result = await analyzeFaceShape(userImage, useStylebook ? keptStyles : undefined);
      setAnalysis(result);
      
      if (!isRefresh) {
        setStep('studio');
        setResultImage(null);
        setSelectedRecommendation(null);
      }
      
      if (useStylebook) setActiveTab('recommend');
      
      // Auto-apply a random hairstyle from recommendations only if it's the first analysis
      // or if the user specifically asked for a refresh and we want to show something new immediately.
      // For "only that part changes", maybe we should NOT auto-apply if it's a refresh to keep current preview.
      // But usually users expect a new preview too. Let's keep it for now but only if no style is currently being processed.
      if (!isRefresh && result.recommendations && result.recommendations.length > 0) {
        const randomIndex = Math.floor(Math.random() * result.recommendations.length);
        const randomStyle = result.recommendations[randomIndex];
        processHairstyle(undefined, randomStyle);
      }
    } catch (err) {
      setError('얼굴 분석 중 오류가 발생했습니다. 다시 시도해주세요.');
      if (!isRefresh) setStep('choose-method');
      console.error(err);
    } finally {
      setLoading(false);
      setIsRefreshingRecommendations(false);
    }
  };

  const processHairstyle = async (hairImg?: string, recommendation?: HairstyleRecommendation) => {
    if (!userImage) return;
    const isStudio = step === 'studio';
    if (isStudio) setIsProcessingStyle(true);
    else setLoading(true);
    
    setStep('studio');
    setError(null);
    try {
      const styleDesc = recommendation ? recommendation.name : "추천 스타일";
      const result = await applyHairstyle(userImage, styleDesc, hairImg);
      if (result) {
        setResultImage(result);
        if (recommendation) setSelectedRecommendation(recommendation);
        if (isStudio) setNotification('헤어스타일이 성공적으로 적용되었습니다!');
      } else {
        throw new Error('No result image');
      }
    } catch (err) {
      setError('헤어스타일 적용 중 오류가 발생했습니다. 다른 사진으로 시도해보세요.');
      console.error(err);
    } finally {
      setLoading(false);
      setIsProcessingStyle(false);
    }
  };

  const handleColorChange = async (color: string) => {
    if (!resultImage) return;
    setIsProcessingStyle(true);
    setError(null);
    try {
      const result = await changeHairColor(resultImage, color);
      if (result) {
        setResultImage(result);
        setNotification('헤어 컬러가 성공적으로 변경되었습니다!');
      } else {
        throw new Error('No result image');
      }
    } catch (err) {
      setError('염색 적용 중 오류가 발생했습니다.');
      console.error(err);
    } finally {
      setIsProcessingStyle(false);
    }
  };

  const handleLogin = async () => {
    if (window.aistudio) {
      const hasKey = await window.aistudio.hasSelectedApiKey();
      if (!hasKey) {
        await window.aistudio.openSelectKey();
      }
      setHasApiKey(true);
    }
    setIsLoggedIn(true);
    localStorage.setItem('isLoggedIn', 'true');
    setStep('welcome');
  };

  const handleLogout = () => {
    setIsLoggedIn(false);
    localStorage.removeItem('isLoggedIn');
    setStep('login');
  };

  const reset = () => {
    setStep('welcome');
    setUserImage(null);
    setHairImage(null);
    setAnalysis(null);
    setResultImage(null);
    setError(null);
    setSelectedRecommendation(null);
    setShowColorPicker(false);
    setShowAnalysis(true);
  };

  const handleNewPhoto = () => {
    setUserImage(null);
    setHairImage(null);
    setAnalysis(null);
    setResultImage(null);
    setSelectedRecommendation(null);
    setShowColorPicker(false);
    setKeptStyles([]);
    setStep('upload-user');
  };

  const toggleKeepStyle = (style: HairstyleRecommendation) => {
    setKeptStyles(prev => 
      prev.some(s => s.name === style.name) 
        ? prev.filter(s => s.name !== style.name) 
        : [...prev, style]
    );
  };

  return (
    <div className={cn(
      "min-h-screen flex flex-col items-center bg-[#FDFCFB] p-4 md:p-6",
      step !== 'studio' && "justify-center"
    )}>
      <div className={cn(
        "w-full transition-all duration-500",
        step === 'studio' ? "max-w-6xl" : "max-w-2xl"
      )}>
        <AnimatePresence mode="wait">
          {/* Login Step */}
          {step === 'login' && (
            <motion.div
              key="login"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="max-w-md w-full mx-auto space-y-8"
            >
              <div className="text-center space-y-4">
                <div className="inline-flex items-center justify-center w-20 h-20 rounded-[2.5rem] bg-accent/10 text-accent mb-4">
                  <User size={40} />
                </div>
                <h1 className="text-4xl font-serif tracking-tight">Virtual Hair Studio</h1>
                <p className="text-primary/60">당신에게 가장 잘 어울리는 스타일을 찾아보세요.</p>
              </div>

              <div className="bg-white p-8 rounded-[2.5rem] shadow-xl border border-primary/5 space-y-6 text-center">
                <div className="space-y-2 mb-4">
                  <p className="text-sm text-primary/60">
                    이 서비스는 방문자님의 개인 Gemini 무료 크레딧을 사용합니다.
                  </p>
                  <p className="text-[11px] text-primary/30">
                    구글 계정으로 로그인하여 본인의 API 키를 선택해주세요.<br/>
                    (한 번 로그인하면 브라우저에 저장되어 편리합니다.)
                  </p>
                </div>
                <button 
                  onClick={handleLogin}
                  className="w-full flex items-center justify-center gap-3 py-4 bg-primary text-white rounded-2xl font-bold hover:bg-primary/90 transition-all shadow-lg"
                >
                  <User size={20} />
                  구글 계정으로 로그인 (무료)
                </button>
              </div>
            </motion.div>
          )}

          {/* Welcome Step */}
          {step === 'welcome' && (
            <motion.div
              key="welcome"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="text-center space-y-8"
            >
              <div className="space-y-4">
                <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-accent/10 text-accent mb-4">
                  <Scissors size={40} />
                </div>
                <h1 className="text-5xl md:text-6xl font-serif tracking-tight">
                  HairStyle <span className="italic text-accent">AI</span> Preview
                </h1>
                <p className="text-lg text-primary/60 max-w-md mx-auto font-light">
                  미용실 가기 전, 나에게 가장 잘 어울리는 헤어스타일을 AI로 미리 확인해보세요.
                </p>
              </div>
              
              {!hasApiKey ? (
                <div className="space-y-6 max-w-sm mx-auto">
                  <div className="p-6 bg-accent/5 rounded-[2rem] border border-accent/10">
                    <p className="text-sm text-primary/60 leading-relaxed mb-4">
                      이 서비스는 <strong>방문자님의 개인 Gemini 무료 크레딧</strong>을 사용합니다. 구글 계정으로 로그인하여 본인의 API 키를 선택해주세요.
                    </p>
                    <ul className="text-[11px] text-primary/40 text-left space-y-2 mb-6 list-disc pl-4">
                      <li>Google AI Studio에서 제공하는 무료 티어가 그대로 적용됩니다.</li>
                      <li>한 번 로그인하면 브라우저에 저장되어 편리합니다.</li>
                    </ul>
                    <button
                      onClick={handleOpenKeySelector}
                      className="w-full flex items-center justify-center gap-3 px-8 py-4 bg-primary text-white rounded-full transition-all hover:bg-primary/90 shadow-xl group"
                    >
                      <User size={18} className="group-hover:scale-110 transition-transform" />
                      <span className="font-medium">구글 계정으로 로그인 (무료)</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-6">
                  <div className="flex flex-col items-center gap-4">
                    <button
                      onClick={() => setStep('upload-user')}
                      className="group relative inline-flex items-center gap-3 px-10 py-4 bg-primary text-white rounded-full overflow-hidden transition-all hover:pr-14 shadow-xl"
                    >
                      <span className="font-medium">헤어 스타일링 시작하기</span>
                      <ChevronRight className="absolute right-6 opacity-0 group-hover:opacity-100 transition-all" />
                    </button>
                    
                    <div className="flex items-center gap-6">
                      <button 
                        onClick={() => setIsProfessionalMode(!isProfessionalMode)}
                        className={cn(
                          "text-[11px] px-4 py-2 rounded-full border transition-all",
                          isProfessionalMode 
                            ? "bg-accent/10 border-accent text-accent font-bold" 
                            : "text-primary/30 border-primary/10 hover:text-primary/60"
                        )}
                      >
                        {isProfessionalMode ? "프로페셔널 모드 ON" : "프로페셔널 모드 OFF"}
                      </button>
                      <button 
                        onClick={() => setStep('admin')}
                        className="text-[11px] text-primary/30 hover:text-accent underline"
                      >
                        관리자 설정
                      </button>
                    </div>
                  </div>
                  
                  <button 
                    onClick={handleLogout}
                    className="block mx-auto text-[11px] text-primary/30 hover:text-accent underline"
                  >
                    로그아웃 (다른 계정으로 로그인)
                  </button>
                </div>
              )}
            </motion.div>
          )}

          {/* Upload User Photo */}
          {step === 'upload-user' && (
            <motion.div
              key="upload-user"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.05 }}
              className="space-y-8"
            >
              <div className="text-center space-y-2">
                <h2 className="text-3xl font-serif">본인의 사진을 업로드해주세요</h2>
                <p className="text-primary/60">얼굴이 잘 보이는 정면 사진이 가장 정확합니다.</p>
              </div>

              <div 
                onClick={() => fileInputRef.current?.click()}
                className="aspect-[3/4] max-w-sm mx-auto border-2 border-dashed border-primary/20 rounded-3xl flex flex-col items-center justify-center gap-4 cursor-pointer hover:border-accent hover:bg-accent/5 transition-all group"
              >
                <div className="w-16 h-16 rounded-full bg-primary/5 flex items-center justify-center text-primary/40 group-hover:text-accent group-hover:bg-accent/10 transition-all">
                  <Camera size={32} />
                </div>
                <div className="text-center">
                  <p className="font-medium">사진 선택 또는 드래그</p>
                  <p className="text-sm text-primary/40">JPG, PNG (최대 10MB)</p>
                </div>
                <input 
                  type="file" 
                  ref={fileInputRef} 
                  onChange={handleUserImageUpload} 
                  className="hidden" 
                  accept="image/*"
                />
              </div>

              <div className="flex items-center gap-4 p-4 bg-accent/5 rounded-2xl border border-accent/10">
                <Info className="text-accent shrink-0" size={20} />
                <p className="text-sm text-accent/80">
                  최초 실행 시 가이드: 정면을 응시하고 안경이나 마스크를 벗은 사진이 좋습니다.
                </p>
              </div>
            </motion.div>
          )}

          {/* Choose Method */}
          {step === 'choose-method' && (
            <motion.div
              key="choose-method"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              className="space-y-8"
            >
              <div className="flex items-center gap-4">
                <button onClick={() => setStep('upload-user')} className="p-2 hover:bg-primary/5 rounded-full">
                  <ArrowLeft size={20} />
                </button>
                <h2 className="text-3xl font-serif">어떻게 진행할까요?</h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <button
                  onClick={() => setStep('upload-hair')}
                  className="p-8 bg-white border border-primary/10 rounded-3xl text-left hover:border-accent hover:shadow-lg transition-all space-y-4 group"
                >
                  <div className="w-12 h-12 rounded-2xl bg-primary/5 flex items-center justify-center group-hover:bg-accent/10 group-hover:text-accent transition-all">
                    <ImageIcon size={24} />
                  </div>
                  <div>
                    <h3 className="text-xl font-medium">원하는 스타일 업로드</h3>
                    <p className="text-primary/60 text-sm">해보고 싶은 헤어스타일 사진이 있어요.</p>
                  </div>
                </button>

                <button
                  onClick={() => startAnalysis()}
                  className="p-8 bg-white border border-primary/10 rounded-3xl text-left hover:border-accent hover:shadow-lg transition-all space-y-4 group"
                >
                  <div className="w-12 h-12 rounded-2xl bg-primary/5 flex items-center justify-center group-hover:bg-accent/10 group-hover:text-accent transition-all">
                    <Sparkles size={24} />
                  </div>
                  <div>
                    <h3 className="text-xl font-medium">AI 스타일 추천</h3>
                    <p className="text-primary/60 text-sm">내 얼굴형에 맞는 스타일을 추천받고 싶어요.</p>
                  </div>
                </button>
              </div>
            </motion.div>
          )}

          {/* Upload Hair Photo */}
          {step === 'upload-hair' && (
            <motion.div
              key="upload-hair"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="space-y-8"
            >
              <div className="flex items-center gap-4">
                <button onClick={() => setStep('choose-method')} className="p-2 hover:bg-primary/5 rounded-full">
                  <ArrowLeft size={20} />
                </button>
                <div className="space-y-1">
                  <h2 className="text-3xl font-serif">적용할 헤어스타일 사진</h2>
                  <p className="text-primary/60">모델이나 연예인의 헤어스타일 사진을 올려주세요.</p>
                </div>
              </div>

              <div 
                onClick={() => hairInputRef.current?.click()}
                className="aspect-square max-w-sm mx-auto border-2 border-dashed border-primary/20 rounded-3xl flex flex-col items-center justify-center gap-4 cursor-pointer hover:border-accent hover:bg-accent/5 transition-all group"
              >
                <div className="w-16 h-16 rounded-full bg-primary/5 flex items-center justify-center text-primary/40 group-hover:text-accent group-hover:bg-accent/10 transition-all">
                  <Upload size={32} />
                </div>
                <div className="text-center">
                  <p className="font-medium">헤어스타일 사진 선택</p>
                </div>
                <input 
                  type="file" 
                  ref={hairInputRef} 
                  onChange={handleHairImageUpload} 
                  className="hidden" 
                  accept="image/*"
                />
              </div>
            </motion.div>
          )}

          {/* Analyzing / Loading */}
          {(step === 'analyzing' || loading) && (
            <motion.div
              key="loading"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="flex flex-col items-center justify-center space-y-8 py-32 bg-white rounded-[3rem] shadow-sm w-full border border-primary/5"
            >
              <div className="relative">
                <Loader2 className="animate-spin text-accent" size={64} />
                <Sparkles className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-accent/40" size={24} />
              </div>
              <div className="text-center space-y-3">
                <h3 className="text-3xl font-serif">
                  {step === 'analyzing' ? '얼굴형을 분석하고 있습니다' : 'AI가 작업 중입니다'}
                </h3>
                <p className="text-primary/60 text-lg">잠시만 기다려주세요...</p>
              </div>
            </motion.div>
          )}

          {/* Studio View (Combined Analysis, Recommendations, and Result) */}
          {step === 'studio' && !loading && (
            <motion.div
              key="studio"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className={cn("space-y-6", isProfessionalMode && "max-w-none w-full px-4")}
            >
              {/* Notification Toast */}
              <AnimatePresence>
                {notification && (
                  <motion.div
                    initial={{ opacity: 0, y: -50 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -50 }}
                    className="fixed top-6 left-1/2 -translate-x-1/2 z-[100] flex items-center gap-3 px-6 py-3 bg-primary text-white rounded-full shadow-2xl border border-white/20"
                  >
                    <CheckCircle2 size={18} className="text-accent" />
                    <span className="text-sm font-medium">{notification}</span>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <h2 className="text-2xl font-serif">Hair Studio</h2>
                    {isProfessionalMode && (
                      <span className="px-2 py-0.5 bg-accent text-white text-[10px] font-bold rounded uppercase tracking-tighter">PRO</span>
                    )}
                  </div>
                  <p className="text-xs text-primary/40">당신만을 위한 퍼스널 헤어 컨설팅</p>
                </div>
                <div className="flex gap-2">
                  <button 
                    onClick={handleNewPhoto}
                    className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2.5 bg-white border border-primary/10 rounded-full text-xs text-primary/60 hover:text-primary hover:border-primary/20 transition-all shadow-sm"
                  >
                    <Camera size={14} />
                    <span>새 사진</span>
                  </button>
                  <button 
                    onClick={reset}
                    className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2.5 bg-white border border-primary/10 rounded-full text-xs text-primary/60 hover:text-primary hover:border-primary/20 transition-all shadow-sm"
                  >
                    <RotateCcw size={14} />
                    <span>처음으로</span>
                  </button>
                </div>
              </div>

              <div className={cn(
                "grid gap-6 items-start",
                isProfessionalMode ? "grid-cols-1 lg:grid-cols-3" : "grid-cols-1 lg:grid-cols-12"
              )}>
                {/* Left Column: Result Image & Controls */}
                <div className={cn(
                  "space-y-6 lg:sticky lg:top-6",
                  isProfessionalMode ? "lg:col-span-1" : "lg:col-span-5"
                )}>
                  <div className="space-y-4">
                    <div className="relative aspect-[3/4] rounded-[2.5rem] overflow-hidden shadow-2xl bg-black/5 ring-1 ring-primary/5">
                      {resultImage ? (
                        <img 
                          src={resultImage} 
                          alt="Result" 
                          className={cn(
                            "w-full h-full object-cover transition-opacity duration-500",
                            isProcessingStyle ? "opacity-40" : "opacity-100"
                          )}
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center text-primary/20 space-y-4 bg-white/50">
                          <Scissors size={48} className="opacity-20" />
                          <p className="font-serif text-lg opacity-40">스타일을 선택해보세요</p>
                        </div>
                      )}

                      {/* Localized Loading Overlay */}
                      <AnimatePresence>
                        {isProcessingStyle && (
                          <motion.div 
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-white/40 backdrop-blur-[2px]"
                          >
                            <div className="relative">
                              <Loader2 className="animate-spin text-accent" size={48} />
                              <Sparkles className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-accent/40" size={18} />
                            </div>
                            <div className="mt-4 text-center">
                              <p className="text-sm font-bold text-primary">AI 스타일 변환 중...</p>
                              <p className="text-[10px] text-primary/60">얼굴을 유지하며 머리 모양을 바꾸고 있습니다</p>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                      
                      {/* Original Thumbnail Overlay */}
                      {userImage && resultImage && !isProcessingStyle && (
                        <button 
                          onClick={() => setShowComparison(true)}
                          className="absolute bottom-6 right-6 w-16 h-20 sm:w-20 sm:h-28 rounded-2xl border-2 border-white shadow-lg overflow-hidden bg-white group/thumb hover:scale-105 transition-transform"
                        >
                          <div className="absolute inset-0 bg-black/0 group-hover/thumb:bg-black/20 flex items-center justify-center transition-colors">
                            <Sparkles className="text-white opacity-0 group-hover/thumb:opacity-100 transition-opacity" size={16} />
                          </div>
                          <div className="absolute top-0 left-0 w-full bg-black/40 text-[7px] sm:text-[8px] text-white text-center py-0.5 font-medium">
                            원본 보기
                          </div>
                          <img 
                            src={userImage} 
                            alt="Original" 
                            className="w-full h-full object-cover"
                            referrerPolicy="no-referrer"
                          />
                        </button>
                      )}
                    </div>

                    {/* Action Tabs */}
                    {resultImage && (
                      <div className="grid grid-cols-2 gap-3">
                        <button
                          onClick={() => setShowColorPicker(!showColorPicker)}
                          disabled={isProcessingStyle}
                          className={cn(
                            "flex items-center justify-center gap-2 py-4 rounded-2xl font-medium transition-all border text-sm shadow-sm",
                            showColorPicker ? "bg-accent text-white border-accent" : "bg-white text-primary border-primary/10 hover:border-accent",
                            isProcessingStyle && "opacity-50 cursor-not-allowed"
                          )}
                        >
                          <Palette size={16} />
                          머리색 변경
                        </button>
                        <button
                          onClick={() => {
                            const link = document.createElement('a');
                            link.href = resultImage;
                            link.download = 'hairstyle-preview.png';
                            link.click();
                          }}
                          disabled={isProcessingStyle}
                          className={cn(
                            "flex items-center justify-center gap-2 py-4 bg-primary text-white rounded-2xl font-medium hover:bg-primary/90 transition-all text-sm shadow-sm",
                            isProcessingStyle && "opacity-50 cursor-not-allowed"
                          )}
                        >
                          <Download size={16} />
                          이미지 저장
                        </button>
                      </div>
                    )}

                    {/* Style Details */}
                    {selectedRecommendation && (
                      <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="p-6 bg-white border border-primary/10 rounded-[2rem] space-y-4 shadow-sm"
                      >
                        <div className="flex items-center gap-3 border-b border-primary/5 pb-3">
                          <div className="w-10 h-10 rounded-full bg-accent/10 flex items-center justify-center text-accent">
                            <Scissors size={20} />
                          </div>
                          <div>
                            <h4 className="font-serif text-lg leading-tight">{selectedRecommendation.name}</h4>
                            <p className="text-[11px] text-primary/40">스타일 상세 분석</p>
                          </div>
                        </div>
                        
                        <div className="space-y-4">
                          <div className="space-y-1.5">
                            <span className="text-[10px] font-bold text-primary/30 uppercase tracking-wider">스타일 특징</span>
                            <p className="text-xs text-primary/70 leading-relaxed">{selectedRecommendation.description}</p>
                          </div>
                          
                          <div className="grid grid-cols-2 gap-3">
                            <div className="p-4 bg-accent/5 rounded-2xl border border-accent/10 space-y-1">
                              <span className="text-[9px] font-bold text-accent/60 uppercase tracking-wider">장점</span>
                              <p className="text-[11px] text-primary/80 leading-tight">{selectedRecommendation.pros}</p>
                            </div>
                            <div className="p-4 bg-primary/5 rounded-2xl border border-primary/5 space-y-1">
                              <span className="text-[9px] font-bold text-primary/30 uppercase tracking-wider">예상 효과</span>
                              <p className="text-[11px] text-primary/80 leading-tight">{selectedRecommendation.expectedEffect}</p>
                            </div>
                          </div>
                        </div>
                      </motion.div>
                    )}

                    {/* Color Picker */}
                    <AnimatePresence>
                      {showColorPicker && resultImage && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          className="overflow-hidden"
                        >
                          <div className="p-5 sm:p-6 bg-white border border-primary/10 rounded-[2rem] space-y-6 shadow-sm">
                            {/* Custom Color Palette */}
                            <div className="space-y-3">
                              <div className="flex items-center justify-between px-1">
                                <span className="text-[11px] font-bold text-primary/40 uppercase tracking-wider flex items-center gap-2">
                                  <Pipette size={12} />
                                  커스텀 컬러 파레트
                                </span>
                                <span className="text-[10px] font-mono text-primary/30">{customColor.toUpperCase()}</span>
                              </div>
                              <div className="flex items-center gap-4 p-4 bg-primary/5 rounded-2xl border border-primary/5">
                                <div className="relative w-14 h-14 shrink-0">
                                  <input 
                                    type="color" 
                                    value={customColor}
                                    onChange={(e) => {
                                      setCustomColor(e.target.value);
                                      updateRecommendations(e.target.value);
                                    }}
                                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                                  />
                                  <div 
                                    className="w-full h-full rounded-2xl border-2 border-white shadow-inner"
                                    style={{ backgroundColor: customColor }}
                                  />
                                  <div className="absolute -bottom-1 -right-1 w-6 h-6 bg-white rounded-full shadow-sm flex items-center justify-center border border-primary/5 pointer-events-none">
                                    <Pipette size={12} className="text-primary/40" />
                                  </div>
                                </div>
                                <div className="flex-1 space-y-2">
                                  <p className="text-[11px] text-primary/60 leading-tight">원하는 색상을 직접 선택해보세요.</p>
                                  <button 
                                    onClick={() => handleColorChange(`hex color ${customColor}`)}
                                    disabled={isProcessingStyle}
                                    className="w-full py-2.5 bg-primary text-white text-[11px] font-medium rounded-xl hover:bg-primary/90 transition-all shadow-sm disabled:opacity-50"
                                  >
                                    선택한 색상 적용하기
                                  </button>
                                </div>
                              </div>
                            </div>

                            {/* Trendy Recommendations */}
                            <div className="space-y-3">
                              <span className="text-[11px] font-bold text-primary/40 uppercase tracking-wider px-1 block">
                                비슷한 트렌디 컬러 추천
                              </span>
                              <div className="grid grid-cols-5 gap-3">
                                {recommendedTrendy.map((color) => (
                                  <button
                                    key={color.value}
                                    disabled={isProcessingStyle}
                                    onClick={() => {
                                      handleColorChange(color.value);
                                      setCustomColor(color.hex);
                                    }}
                                    className="group flex flex-col items-center gap-1.5 transition-transform active:scale-95 disabled:opacity-50"
                                    title={color.name}
                                  >
                                    <div 
                                      className="w-10 h-10 rounded-full border-2 border-white shadow-sm group-hover:shadow-md group-hover:scale-110 transition-all" 
                                      style={{ backgroundColor: color.hex }}
                                    />
                                    <span className="text-[8px] text-primary/40 font-medium truncate w-full text-center">
                                      {color.name.split(' ')[0]}
                                    </span>
                                  </button>
                                ))}
                              </div>
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </div>

                {/* Right Column: Analysis & Recommendations */}
                <div className={cn(
                  "space-y-6",
                  isProfessionalMode ? "lg:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-6 space-y-0" : "lg:col-span-7"
                )}>
                  {/* Tabs Container */}
                  <div className="bg-white border border-primary/10 rounded-[2.5rem] overflow-hidden shadow-sm flex flex-col min-h-[500px]">
                    {/* Tab Headers */}
                    <div className="flex border-b border-primary/5 bg-primary/[0.01]">
                      <button 
                        onClick={() => setActiveTab('recommend')}
                        className={cn(
                          "flex-1 py-5 text-xs font-bold uppercase tracking-widest transition-all relative",
                          activeTab === 'recommend' ? "text-accent" : "text-primary/40 hover:text-primary/60"
                        )}
                      >
                        <div className="flex items-center justify-center gap-2">
                          <Sparkles size={14} />
                          AI 추천 스타일
                        </div>
                        {activeTab === 'recommend' && (
                          <motion.div 
                            layoutId="activeTab"
                            className="absolute bottom-0 left-0 right-0 h-0.5 bg-accent"
                          />
                        )}
                      </button>
                      <button 
                        onClick={() => setActiveTab('stylebook')}
                        className={cn(
                          "flex-1 py-5 text-xs font-bold uppercase tracking-widest transition-all relative",
                          activeTab === 'stylebook' ? "text-accent" : "text-primary/40 hover:text-primary/60"
                        )}
                      >
                        <div className="flex items-center justify-center gap-2">
                          <Bookmark size={14} />
                          나의 스타일북 ({keptStyles.length})
                        </div>
                        {activeTab === 'stylebook' && (
                          <motion.div 
                            layoutId="activeTab"
                            className="absolute bottom-0 left-0 right-0 h-0.5 bg-accent"
                          />
                        )}
                      </button>
                    </div>

                    {/* Tab Content */}
                    <div className="p-6 flex-1 flex flex-col">
                      <AnimatePresence mode="wait">
                        {activeTab === 'recommend' ? (
                          <motion.div
                            key="recommend"
                            initial={{ opacity: 0, x: -10 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: 10 }}
                            className="space-y-4 flex-1 flex flex-col"
                          >
                            <div className="flex items-center justify-between mb-2">
                              <span className="text-[10px] font-bold text-primary/30 uppercase tracking-wider">얼굴형 맞춤 추천</span>
                              <button 
                                onClick={() => startAnalysis(false)}
                                disabled={isRefreshingRecommendations || isProcessingStyle}
                                className="flex items-center gap-1.5 text-[11px] text-accent hover:underline font-medium disabled:opacity-50"
                              >
                                <RefreshCw size={12} className={cn(isRefreshingRecommendations && "animate-spin")} />
                                {isRefreshingRecommendations ? "분석 중..." : "새로운 추천"}
                              </button>
                            </div>

                            <div className="grid gap-3 relative">
                              {isRefreshingRecommendations && (
                                <div className="absolute inset-0 bg-white/60 backdrop-blur-[2px] z-10 flex items-center justify-center rounded-[1.5rem]">
                                  <div className="flex flex-col items-center gap-2">
                                    <Loader2 className="animate-spin text-accent" size={24} />
                                    <span className="text-[10px] font-bold text-accent uppercase tracking-widest">새로운 스타일 분석 중</span>
                                  </div>
                                </div>
                              )}
                              {analysis?.recommendations.map((style, i) => {
                                const isSelected = selectedRecommendation?.name === style.name;
                                const isKept = keptStyles.some(s => s.name === style.name);
                                return (
                                  <div key={i} className="flex gap-2">
                                    <button
                                      onClick={() => processHairstyle(undefined, style)}
                                      disabled={isProcessingStyle}
                                      className={cn(
                                        "flex-1 flex items-center justify-between p-5 rounded-[1.5rem] transition-all text-left border shadow-sm disabled:opacity-50",
                                        isSelected 
                                          ? "bg-accent/5 border-accent" 
                                          : "bg-white border-primary/5 hover:border-accent/30"
                                      )}
                                    >
                                      <div className="space-y-1">
                                        <span className={cn("text-sm font-semibold block", isSelected && "text-accent")}>{style.name}</span>
                                        <span className="text-[11px] text-primary/40 block line-clamp-1 leading-tight">{style.description}</span>
                                      </div>
                                      {isSelected && <Check className="text-accent" size={18} />}
                                    </button>
                                    <button
                                      onClick={() => toggleKeepStyle(style)}
                                      className={cn(
                                        "px-5 rounded-[1.5rem] border transition-all flex items-center justify-center shadow-sm",
                                        isKept 
                                          ? "bg-accent text-white border-accent" 
                                          : "bg-white border-primary/5 text-primary/20 hover:text-accent hover:border-accent/30"
                                      )}
                                    >
                                      {isKept ? <BookmarkCheck size={20} /> : <Bookmark size={20} />}
                                    </button>
                                  </div>
                                );
                              })}
                            </div>
                          </motion.div>
                        ) : (
                          <motion.div
                            key="stylebook"
                            initial={{ opacity: 0, x: 10 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: -10 }}
                            className="space-y-4 flex-1 flex flex-col"
                          >
                            <div className="flex items-center justify-between mb-2">
                              <span className="text-[10px] font-bold text-primary/30 uppercase tracking-wider">저장된 스타일북</span>
                              <div className="flex items-center gap-3">
                                <button 
                                  onClick={() => {
                                    const text = `나의 가상 스타일북:\n${keptStyles.map(s => `- ${s.name}: ${s.description}`).join('\n')}`;
                                    navigator.clipboard.writeText(text);
                                    setNotification('스타일북 정보가 클립보드에 복사되었습니다!');
                                  }}
                                  className="text-[10px] text-accent font-bold hover:underline flex items-center gap-1"
                                >
                                  <Share2 size={10} />
                                  공유하기
                                </button>
                                <span className="text-[10px] text-primary/30">{keptStyles.length}개의 스타일</span>
                              </div>
                            </div>

                            {keptStyles.length > 0 ? (
                              <>
                                <div className="grid grid-cols-1 gap-3 flex-1">
                                  {keptStyles.map((style, i) => (
                                    <div key={i} className="flex items-center gap-2 group">
                                      <button
                                        onClick={() => processHairstyle(undefined, style)}
                                        disabled={isProcessingStyle}
                                        className={cn(
                                          "flex-1 flex items-center justify-between p-4 bg-white border border-primary/5 rounded-2xl hover:border-accent transition-all text-left shadow-sm disabled:opacity-50",
                                          selectedRecommendation?.name === style.name && "border-accent bg-accent/5"
                                        )}
                                      >
                                        <span className="text-xs font-medium">{style.name}</span>
                                        <ChevronRight size={14} className="text-primary/20" />
                                      </button>
                                      <button 
                                        onClick={() => toggleKeepStyle(style)}
                                        className="p-4 bg-white border border-primary/5 rounded-2xl text-red-400 hover:bg-red-50 transition-colors shadow-sm"
                                      >
                                        <Trash2 size={16} />
                                      </button>
                                    </div>
                                  ))}
                                </div>

                                <div className="pt-6 mt-auto border-t border-primary/5">
                                  <button
                                    onClick={() => startAnalysis(true)}
                                    disabled={loading || isRefreshingRecommendations || isProcessingStyle}
                                    className="w-full py-4 bg-accent text-white rounded-2xl font-bold text-sm shadow-lg shadow-accent/20 hover:bg-accent/90 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                                  >
                                    {isRefreshingRecommendations ? (
                                      <Loader2 size={18} className="animate-spin" />
                                    ) : (
                                      <Sparkles size={18} />
                                    )}
                                    {isRefreshingRecommendations ? "스타일 분석 중..." : "스타일북 기반 맞춤 추천받기"}
                                  </button>
                                  <p className="text-[10px] text-center text-primary/40 mt-3">
                                    저장된 스타일들의 특징을 분석하여 당신의 취향을 반영한 새로운 스타일을 제안합니다.
                                  </p>
                                </div>
                              </>
                            ) : (
                              <div className="flex-1 flex flex-col items-center justify-center text-center p-10 space-y-4">
                                <div className="w-16 h-16 rounded-full bg-primary/5 flex items-center justify-center text-primary/20">
                                  <Bookmark size={32} />
                                </div>
                                <div className="space-y-1">
                                  <p className="text-sm font-bold text-primary/60">스타일북이 비어있습니다</p>
                                  <p className="text-xs text-primary/40">마음에 드는 스타일을 북마크하여 나만의 스타일북을 만들어보세요.</p>
                                </div>
                                <button 
                                  onClick={() => setActiveTab('recommend')}
                                  className="text-xs text-accent font-bold hover:underline"
                                >
                                  추천 스타일 보러가기
                                </button>
                              </div>
                            )}
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  </div>

                  <div className="space-y-6">
                    {/* Analysis Result */}
                    {analysis && (
                      <div className="bg-white border border-primary/10 rounded-[2.5rem] overflow-hidden shadow-sm">
                        <div className="px-6 py-5 border-b border-primary/5 flex items-center justify-between bg-primary/[0.01]">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-full bg-accent/10 flex items-center justify-center text-accent">
                              <User size={18} />
                            </div>
                            <h3 className="font-serif text-lg">얼굴형 분석 리포트</h3>
                          </div>
                          <div className="px-4 py-1.5 bg-accent/10 text-accent rounded-full text-[10px] font-bold uppercase tracking-wider">
                            {analysis.faceShape}
                          </div>
                        </div>
                        
                        <div className="p-6 space-y-6">
                          <p className="text-sm text-primary/70 leading-relaxed whitespace-pre-wrap">{analysis.description}</p>
                          
                          <div className="grid grid-cols-2 gap-3">
                            <div className="p-4 bg-primary/5 rounded-[1.5rem] space-y-1 border border-primary/5">
                              <span className="text-[9px] font-bold text-primary/30 uppercase tracking-wider">눈썹</span>
                              <p className="text-[11px] text-primary/80 leading-tight">{analysis.features.eyebrows}</p>
                            </div>
                            <div className="p-4 bg-primary/5 rounded-[1.5rem] space-y-1 border border-primary/5">
                              <span className="text-[9px] font-bold text-primary/30 uppercase tracking-wider">눈</span>
                              <p className="text-[11px] text-primary/80 leading-tight">{analysis.features.eyes}</p>
                            </div>
                            <div className="p-4 bg-primary/5 rounded-[1.5rem] space-y-1 border border-primary/5">
                              <span className="text-[9px] font-bold text-primary/30 uppercase tracking-wider">코</span>
                              <p className="text-[11px] text-primary/80 leading-tight">{analysis.features.nose}</p>
                            </div>
                            <div className="p-4 bg-primary/5 rounded-[1.5rem] space-y-1 border border-primary/5">
                              <span className="text-[9px] font-bold text-primary/30 uppercase tracking-wider">입술</span>
                              <p className="text-[11px] text-primary/80 leading-tight">{analysis.features.lips}</p>
                            </div>
                          </div>
                          <div className="p-5 bg-accent/5 rounded-[1.5rem] border border-accent/10">
                            <span className="text-[10px] font-bold text-accent/60 uppercase tracking-wider block mb-1.5">종합 분석</span>
                            <p className="text-xs text-primary/80 leading-relaxed">{analysis.features.overall}</p>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {/* Admin Page */}
          {step === 'admin' && (
            <motion.div
              key="admin"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="space-y-8 max-w-4xl mx-auto"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <button onClick={() => setStep('welcome')} className="p-2 hover:bg-primary/5 rounded-full">
                    <ArrowLeft size={20} />
                  </button>
                  <h2 className="text-3xl font-serif">관리자 설정</h2>
                </div>
                <div className="px-4 py-1.5 bg-primary text-white rounded-full text-[10px] font-bold uppercase tracking-wider">
                  Admin Active
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="md:col-span-2 space-y-6">
                  <div className="bg-white p-8 rounded-[2.5rem] border border-primary/10 shadow-sm space-y-6">
                    <h3 className="text-xl font-serif border-b pb-4">서비스 통계</h3>
                    <div className="grid grid-cols-3 gap-4">
                      <div className="p-4 bg-primary/5 rounded-2xl text-center">
                        <p className="text-[10px] text-primary/40 uppercase font-bold">오늘 방문자</p>
                        <p className="text-2xl font-serif">128</p>
                      </div>
                      <div className="p-4 bg-primary/5 rounded-2xl text-center">
                        <p className="text-[10px] text-primary/40 uppercase font-bold">AI 분석 횟수</p>
                        <p className="text-2xl font-serif">452</p>
                      </div>
                      <div className="p-4 bg-primary/5 rounded-2xl text-center">
                        <p className="text-[10px] text-primary/40 uppercase font-bold">평균 만족도</p>
                        <p className="text-2xl font-serif">4.8</p>
                      </div>
                    </div>
                  </div>

                  <div className="bg-white p-8 rounded-[2.5rem] border border-primary/10 shadow-sm space-y-6">
                    <h3 className="text-xl font-serif border-b pb-4">시스템 설정</h3>
                    <div className="space-y-4">
                      <div className="flex items-center justify-between p-4 bg-primary/5 rounded-2xl">
                        <div>
                          <p className="font-medium">프로페셔널 모드 기본 활성화</p>
                          <p className="text-xs text-primary/40">태블릿 접속 시 자동으로 프로 모드를 켭니다.</p>
                        </div>
                        <div className="w-12 h-6 bg-primary/20 rounded-full relative cursor-pointer">
                          <div className="absolute left-1 top-1 w-4 h-4 bg-white rounded-full shadow-sm" />
                        </div>
                      </div>
                      <div className="flex items-center justify-between p-4 bg-primary/5 rounded-2xl">
                        <div>
                          <p className="font-medium">고해상도 이미지 생성</p>
                          <p className="text-xs text-primary/40">더 선명한 결과를 위해 리소스를 더 사용합니다.</p>
                        </div>
                        <div className="w-12 h-6 bg-accent rounded-full relative cursor-pointer">
                          <div className="absolute right-1 top-1 w-4 h-4 bg-white rounded-full shadow-sm" />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="space-y-6">
                  <div className="bg-accent/5 p-6 rounded-[2rem] border border-accent/10 space-y-4">
                    <h4 className="font-bold text-accent text-sm uppercase tracking-widest">관리자 알림</h4>
                    <div className="space-y-3">
                      <div className="p-3 bg-white rounded-xl text-[11px] border border-accent/10">
                        <p className="font-bold">신규 기능 업데이트</p>
                        <p className="text-primary/60">애니메이션 캐릭터 지원 기능이 활성화되었습니다.</p>
                      </div>
                      <div className="p-3 bg-white rounded-xl text-[11px] border border-accent/10">
                        <p className="font-bold">시스템 점검</p>
                        <p className="text-primary/60">내일 새벽 2시부터 4시까지 점검이 예정되어 있습니다.</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Comparison Modal */}
        <AnimatePresence>
          {showComparison && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 backdrop-blur-sm"
            >
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                className="relative w-full max-w-5xl bg-white rounded-3xl overflow-hidden shadow-2xl"
              >
                {/* Modal Header */}
                <div className="absolute top-4 right-4 z-10">
                  <button 
                    onClick={() => setShowComparison(false)}
                    className="p-2 bg-black/20 hover:bg-black/40 text-white rounded-full transition-colors backdrop-blur-md"
                  >
                    <X size={24} />
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 h-full">
                  {/* Original */}
                  <div className="relative aspect-[3/4] md:aspect-auto md:h-[80vh]">
                    <img 
                      src={userImage!} 
                      alt="Original" 
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                    <div className="absolute top-6 left-6 px-4 py-2 bg-black/40 backdrop-blur-md text-white rounded-full text-sm font-medium">
                      Original
                    </div>
                  </div>
                  
                  {/* Result */}
                  <div className="relative aspect-[3/4] md:aspect-auto md:h-[80vh] border-t md:border-t-0 md:border-l border-white/10">
                    <img 
                      src={resultImage!} 
                      alt="AI Result" 
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                    <div className="absolute top-6 left-6 px-4 py-2 bg-accent/80 backdrop-blur-md text-white rounded-full text-sm font-medium">
                      AI Preview
                    </div>
                  </div>
                </div>

                {/* Modal Footer (Mobile Info) */}
                <div className="md:hidden p-4 text-center bg-white border-t border-primary/5">
                  <p className="text-xs text-primary/40">좌우로 비교해보세요</p>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {error && (
          <div className="mt-8 p-4 bg-red-50 text-red-600 rounded-2xl border border-red-100 flex items-center gap-3">
            <Info size={20} />
            <p className="text-sm">{error}</p>
          </div>
        )}
      </div>
    </div>
  );
}
