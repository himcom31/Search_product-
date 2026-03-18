//import { useState } from 'react'
import reactLogo from './assets/react.svg'
import viteLogo from './assets/vite.svg'
import heroImg from './assets/hero.png'
//import './index.css'



import React, { useState, useEffect, useRef, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import * as THREE from 'three';
import { 
  Search, Sparkles, ShoppingCart, Laptop, Smartphone, 
  Headphones, Watch, AlertCircle, Loader2, X, Star, 
  ArrowRight, Zap, Scale, Volume2, Plus
} from 'lucide-react';

// --- Configuration ---
const apiKey = "AIzaSyANViuZ6K-bLKth85I7LG5nJPwessIxtTM"; 
const BASE_URL = "https://generativelanguage.googleapis.com/v1beta/models";


const TEXT_MODEL = "gemini-2.5-flash"; 
const TTS_MODEL = "gemini-2.5-pro-tts";




const PRODUCT_DATABASE = [
  { id: 1, name: "iPhone 15", category: "Smartphone", price: 799, specs: "128GB, A16 Bionic chip", rating: 4.8, color: "from-blue-500 to-cyan-500" },
  { id: 2, name: "Samsung Galaxy A54", category: "Smartphone", price: 449, specs: "128GB, Awesome Graphite", rating: 4.5, color: "from-slate-500 to-slate-700" },
  { id: 3, name: "Google Pixel 7a", category: "Smartphone", price: 499, specs: "128GB, Google Tensor G2", rating: 4.6, color: "from-orange-500 to-rose-500" },
  { id: 4, name: "MacBook Air M2", category: "Laptop", price: 1099, specs: "8GB RAM, 256GB SSD", rating: 4.9, color: "from-indigo-500 to-purple-500" },
  { id: 5, name: "HP Victus 15", category: "Laptop", price: 799, specs: "GTX 1650, 8GB RAM", rating: 4.2, color: "from-emerald-500 to-teal-500" },
  { id: 6, name: "Sony WH-1000XM5", category: "Headphones", price: 399, specs: "Industry Leading Noise Canceling", rating: 4.9, color: "from-zinc-600 to-zinc-900" },
  { id: 7, name: "Anker Soundcore Q30", category: "Headphones", price: 79, specs: "Hybrid Active Noise Cancelling", rating: 4.4, color: "from-cyan-500 to-blue-500" },
  { id: 8, name: "Apple Watch Series 9", category: "Watch", price: 399, specs: "Always-On Retina display", rating: 4.7, color: "from-red-500 to-pink-500" },
  { id: 9, name: "Fitbit Charge 6", category: "Watch", price: 159, specs: "Built-in GPS, Heart Rate", rating: 4.3, color: "from-teal-500 to-emerald-500" },
  { id: 10, name: "Dell XPS 13", category: "Laptop", price: 999, specs: "i7, 16GB RAM, 512GB SSD", rating: 4.8, color: "from-sky-500 to-indigo-500" },
  { id: 11, name: "Razer Blade 16", category: "Laptop", price: 2699, specs: "RTX 4080, 32GB RAM", rating: 4.9, color: "from-lime-500 to-green-600" },
  { id: 12, name: "Nothing Phone (2)", category: "Smartphone", price: 599, specs: "Snapdragon 8+ Gen 1", rating: 4.5, color: "from-neutral-600 to-black" }
];

// --- 3D Background Component ---
const ThreeBackground = () => {
  const containerRef = useRef();

  useEffect(() => {
    let scene, camera, renderer, particles;
    let mouseX = 0, mouseY = 0;

    const init = () => {
      scene = new THREE.Scene();
      camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
      camera.position.z = 5;

      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      renderer.setSize(window.innerWidth, window.innerHeight);
      renderer.setPixelRatio(window.devicePixelRatio);
      containerRef.current.appendChild(renderer.domElement);

      // Create Particle Geometry
      const geometry = new THREE.BufferGeometry();
      const vertices = [];
      for (let i = 0; i < 2000; i++) {
        vertices.push(
          Math.random() * 20 - 10,
          Math.random() * 20 - 10,
          Math.random() * 20 - 10
        );
      }
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));

      const material = new THREE.PointsMaterial({
        size: 0.03,
        color: 0x6366f1, // indigo-500
        transparent: true,
        opacity: 0.6,
        blending: THREE.AdditiveBlending
      });

      particles = new THREE.Points(geometry, material);
      scene.add(particles);

      const handleResize = () => {
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
      };

      const handleMouseMove = (event) => {
        mouseX = (event.clientX / window.innerWidth) * 2 - 1;
        mouseY = -(event.clientY / window.innerHeight) * 2 + 1;
      };

      window.addEventListener('resize', handleResize);
      window.addEventListener('mousemove', handleMouseMove);

      const animate = () => {
        requestAnimationFrame(animate);
        particles.rotation.y += 0.001;
        particles.rotation.x += 0.0005;

        // Smoothly move particles based on mouse
        particles.position.x += (mouseX * 0.5 - particles.position.x) * 0.05;
        particles.position.y += (mouseY * 0.5 - particles.position.y) * 0.05;

        renderer.render(scene, camera);
      };

      animate();
    };

    init();

    return () => {
      if (containerRef.current) {
        containerRef.current.innerHTML = '';
      }
    };
  }, []);

  return <div ref={containerRef} className="fixed inset-0 z-0 pointer-events-none opacity-40" />;
};

export default function App() {
  const [query, setQuery] = useState("");
  const [recommendations, setRecommendations] = useState(PRODUCT_DATABASE);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [aiReasoning, setAiReasoning] = useState("");
  const [compareList, setCompareList] = useState([]);
  const [comparisonResult, setComparisonResult] = useState(null);
  const [isComparing, setIsComparing] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const audioRef = useRef(null);

  const callGemini = async (prompt, systemInstruction, schema, model = TEXT_MODEL) => {
    const url = `${BASE_URL}/${model}:generateContent?key=${apiKey}`;
    const payload = {
      contents: [{ parts: [{ text: prompt }] }],
      systemInstruction: { parts: [{ text: systemInstruction }] },
      generationConfig: schema ? { responseMimeType: "application/json", responseSchema: schema } : {}
    };

    const attempt = async (retry = 0) => {
      try {
        const res = await fetch(url, { method: 'POST', body: JSON.stringify(payload) });
        if (!res.ok) throw new Error();
        return await res.json();
      } catch (e) {
        if (retry < 3) {
          await new Promise(r => setTimeout(r, 1000 * Math.pow(2, retry)));
          return attempt(retry + 1);
        }
        throw e;
      }
    };
    return attempt();
  };

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!query.trim()) { setRecommendations(PRODUCT_DATABASE); setAiReasoning(""); return; }
    
    setIsLoading(true);
    setError(null);
    try {
      const schema = {
        type: "OBJECT",
        properties: {
          recommendedIds: { type: "ARRAY", items: { type: "NUMBER" } },
          explanation: { type: "STRING" }
        }
      };
      const result = await callGemini(
        `User preference: ${query}`,
        `Expert shopping concierge. Filter this list: ${JSON.stringify(PRODUCT_DATABASE)}`,
        schema
      );
      const data = JSON.parse(result.candidates[0].content.parts[0].text);
      setRecommendations(PRODUCT_DATABASE.filter(p => data.recommendedIds.includes(p.id)));
      setAiReasoning(data.explanation);
    } catch (err) {
      setError("AI Service busy. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const generateComparison = async () => {
    if (compareList.length < 2) return;
    setIsComparing(true);
    setComparisonResult(null);
    try {
      const prompt = `Compare: ${JSON.stringify(compareList[0])} vs ${JSON.stringify(compareList[1])}`;
      const system = `Provide a professional shopping comparison. JSON output: { "analysis": "Detailed analysis", "winner": "Product Name", "pros": ["item1", "item2"] }`;
      const schema = {
        type: "OBJECT",
        properties: {
          analysis: { type: "STRING" },
          winner: { type: "STRING" },
          pros: { type: "ARRAY", items: { type: "STRING" } }
        }
      };
      const result = await callGemini(prompt, system, schema);
      setComparisonResult(JSON.parse(result.candidates[0].content.parts[0].text));
    } catch (e) {
      setError("Comparison failed.");
    } finally {
      setIsComparing(false);
    }
  };

  
const speakText = async (text) => {
  if (isSpeaking) {
    audioRef.current?.pause();
    setIsSpeaking(false);
    return;
  }

  setIsSpeaking(true);

  try {
    const url = `${BASE_URL}/${TTS_MODEL}:generateContent?key=${apiKey}`;

    const payload = {
      contents: [{ parts: [{ text: `Read this: ${text}` }] }],
      generationConfig: {
        responseModalities: ["AUDIO"],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: "Puck" }
          }
        }
      }
    };

    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(payload)
    });

    const data = await res.json();
    console.log("FULL RESPONSE:", data);

    const parts = data?.candidates?.[0]?.content?.parts || [];

    const audioPart = parts.find(p => p.inlineData);

    if (!audioPart) {
      console.error("No audio found", data);
      setIsSpeaking(false);
      return;
    }

    const base64Audio = audioPart.inlineData.data;
    const mimeType = audioPart.inlineData.mimeType || "audio/wav";

    const audioSrc = `data:${mimeType};base64,${base64Audio}`;

    if (audioRef.current) {
      audioRef.current.src = audioSrc;

      await audioRef.current.play();

      audioRef.current.onended = () => setIsSpeaking(false);
    }

  } catch (e) {
    console.error("TTS Error:", e);
    setIsSpeaking(false);
  }
};

  const toggleCompare = (product) => {
    if (compareList.find(p => p.id === product.id)) {
      setCompareList(prev => prev.filter(p => p.id !== product.id));
    } else if (compareList.length < 2) {
      setCompareList(prev => [...prev, product]);
    }
  };

  return (
    <div className="w-screen min-h-screen bg-[#020205] text-white font-sans selection:bg-indigo-500/40 overflow-x-hidden pb-32">
      <audio ref={audioRef} hidden />
      <ThreeBackground />
      
      {/* Mesh Gradient Background Overlays */}
      <div className="fixed inset-0 z-0 pointer-events-none">
        <div className="absolute top-0 left-1/4 w-[500px] h-[500px] bg-indigo-600/10 blur-[120px] rounded-full animate-pulse" />
        <div className="absolute bottom-0 right-1/4 w-[500px] h-[500px] bg-purple-600/10 blur-[120px] rounded-full animate-pulse delay-1000" />
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-6 pt-16">
        {/* Hero Section */}
        <header className="mb-20 flex flex-col items-center">
          <motion.div 
            initial={{ opacity: 0, scale: 0.8 }} 
            animate={{ opacity: 1, scale: 1 }} 
            className="mb-8 px-6 py-2 rounded-full border border-white/5 bg-white/5 backdrop-blur-2xl shadow-xl flex items-center gap-3"
          >
            <div className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
            <span className="text-[10px] font-black uppercase tracking-[0.4em] text-slate-300">Neural Concierge Active</span>
          </motion.div>
          
          <motion.h1 
            initial={{ y: 20, opacity: 0 }} 
            animate={{ y: 0, opacity: 1 }}
            className="text-7xl md:text-9xl font-black tracking-tighter text-center leading-[0.8] mb-8"
          >
            Future <br/> <span className="bg-gradient-to-b from-white to-white/40 bg-clip-text text-transparent italic">Boutique.</span>
          </motion.h1>
          
          <motion.p 
            initial={{ opacity: 0 }} 
            animate={{ opacity: 1 }} 
            transition={{ delay: 0.3 }}
            className="text-slate-400 text-center max-w-lg text-lg font-medium"
          >
            Curated by AI. Defined by you. The most personalized shopping experience ever built.
          </motion.p>
        </header>

        {/* Search Experience */}
        <section className="max-w-4xl mx-auto mb-24">
          <motion.div 
            layout
            className="relative p-1.5 rounded-[32px] bg-gradient-to-br from-white/10 to-transparent backdrop-blur-3xl shadow-2xl"
          >
            <form onSubmit={handleSearch} className="relative flex items-center bg-black/40 rounded-[28px] overflow-hidden">
              <Search className="ml-8 text-slate-500" size={24} />
              <input 
                type="text" value={query} onChange={e => setQuery(e.target.value)}
                placeholder="Suggest a minimal laptop for coding..."
                className="w-full bg-transparent py-7 px-6 outline-none text-2xl font-light placeholder:text-slate-700"
              />
              <button disabled={isLoading} className="mr-3 bg-white text-black px-10 py-4 rounded-2xl font-black text-sm uppercase tracking-widest hover:bg-indigo-500 hover:text-white transition-all active:scale-95 disabled:opacity-50">
                {isLoading ? <Loader2 className="animate-spin" size={20} /> : "Search"}
              </button>
            </form>
          </motion.div>

          <AnimatePresence>
            {aiReasoning && !isLoading && (
              <motion.div 
                initial={{ opacity: 0, y: 20 }} 
                animate={{ opacity: 1, y: 0 }} 
                className="mt-8 p-8 rounded-[40px] bg-indigo-500/5 border border-white/5 backdrop-blur-3xl flex gap-6"
              >
                <div className="w-14 h-14 rounded-2xl bg-indigo-500/20 flex items-center justify-center shrink-0">
                  <Sparkles className="text-indigo-400" size={28} />
                </div>
                <div className="flex-grow">
                  <p className="text-indigo-50 text-xl font-medium leading-relaxed italic">"{aiReasoning}"</p>
                  <button 
                    onClick={() => speakText(aiReasoning)}
                    className="mt-6 flex items-center gap-3 text-[10px] font-black text-indigo-400 uppercase tracking-[0.2em] group"
                  >
                    <div className="w-8 h-8 rounded-full border border-indigo-500/30 flex items-center justify-center group-hover:bg-indigo-500 group-hover:text-white transition-all">
                      {isSpeaking ? <Loader2 size={14} className="animate-spin" /> : <Volume2 size={14} />} 
                    </div>
                    Narrate Insight
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </section>

        {/* Product Showcase */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-10">
          <AnimatePresence mode="popLayout">
            {recommendations.map((product) => {
              const isSelected = compareList.find(p => p.id === product.id);
              return (
                <motion.div
                  key={product.id} layout
                  initial={{ opacity: 0, y: 40 }} 
                  animate={{ opacity: 1, y: 0 }}
                  whileHover={{ y: -10 }}
                  className="group relative"
                >
                  <div className={`relative bg-white/[0.03] border ${isSelected ? 'border-indigo-500' : 'border-white/10'} rounded-[48px] p-8 h-full flex flex-col transition-all duration-500 hover:bg-white/[0.05] hover:shadow-[0_40px_80px_-20px_rgba(0,0,0,0.5)]`}>
                    
                    {/* Image Area */}
                    <div className={`relative w-full aspect-square rounded-[36px] mb-8 bg-gradient-to-br ${product.color} p-12 flex items-center justify-center transition-transform duration-700 group-hover:scale-105 overflow-hidden`}>
                      <div className="absolute inset-0 bg-black/10 mix-blend-overlay" />
                      <div className="relative z-10 text-white drop-shadow-2xl opacity-90 group-hover:opacity-100 transition-opacity">
                        {product.category === "Smartphone" && <Smartphone size={80} strokeWidth={1} />}
                        {product.category === "Laptop" && <Laptop size={80} strokeWidth={1} />}
                        {product.category === "Headphones" && <Headphones size={80} strokeWidth={1} />}
                        {product.category === "Watch" && <Watch size={80} strokeWidth={1} />}
                      </div>
                    </div>

                    <div className="flex justify-between items-center mb-4">
                      <span className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-500">{product.category}</span>
                      <div className="flex items-center gap-1.5 text-yellow-400 text-xs font-black px-3 py-1 bg-white/5 rounded-full">
                        <Star size={12} fill="currentColor" /> {product.rating}
                      </div>
                    </div>

                    <h3 className="text-2xl font-bold mb-3 tracking-tight group-hover:text-indigo-300 transition-colors">{product.name}</h3>
                    <p className="text-slate-500 text-sm font-medium leading-relaxed mb-8 line-clamp-2">{product.specs}</p>

                    <div className="mt-auto pt-8 border-t border-white/5 flex items-center justify-between">
                      <div className="flex flex-col">
                        <span className="text-[10px] text-slate-600 font-black tracking-widest uppercase">Pricing</span>
                        <span className="text-3xl font-black tracking-tighter">${product.price}</span>
                      </div>
                      
                      <div className="flex gap-3">
                        <button 
                          onClick={() => toggleCompare(product)}
                          className={`h-14 w-14 rounded-2xl flex items-center justify-center transition-all border ${isSelected ? 'bg-indigo-600 border-indigo-500 text-white' : 'bg-transparent border-white/10 text-slate-500 hover:border-white/40 hover:text-white'}`}
                        >
                          <Scale size={24} />
                        </button>
                        <button className="h-14 w-14 bg-white text-black rounded-2xl flex items-center justify-center hover:bg-indigo-500 hover:text-white transition-all shadow-xl active:scale-90">
                          <ShoppingCart size={24} />
                        </button>
                      </div>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>

        {/* Comparison Result Modal */}
        <AnimatePresence>
          {comparisonResult && (
            <motion.div 
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-black/80 backdrop-blur-xl"
            >
              <motion.div 
                initial={{ scale: 0.9, y: 40 }} animate={{ scale: 1, y: 0 }}
                className="bg-[#0a0a0f] border border-white/10 rounded-[56px] max-w-2xl w-full p-12 shadow-3xl relative overflow-hidden"
              >
                <button onClick={() => setComparisonResult(null)} className="absolute top-10 right-10 text-slate-500 hover:text-white transition-colors">
                  <X size={32} />
                </button>
                
                <div className="flex items-center gap-4 mb-10">
                  <div className="w-16 h-16 rounded-3xl bg-indigo-500/10 flex items-center justify-center">
                    <Scale className="text-indigo-400" size={32} />
                  </div>
                  <div>
                    <h2 className="text-4xl font-black tracking-tighter">AI Comparison</h2>
                    <p className="text-slate-500 text-xs font-bold uppercase tracking-widest">Neural Analysis Engine</p>
                  </div>
                </div>

                <div className="space-y-8">
                  <div className="p-8 bg-white/5 rounded-[32px] border border-white/5">
                    <div className="flex justify-between items-center mb-6">
                      <span className="text-[10px] font-black uppercase tracking-widest text-indigo-400">Deep Insights</span>
                      <button onClick={() => speakText(comparisonResult.analysis)} className="text-indigo-400 hover:scale-110 transition-transform">
                        <Volume2 size={24} />
                      </button>
                    </div>
                    <p className="text-indigo-50 text-xl font-light leading-relaxed italic">"{comparisonResult.analysis}"</p>
                  </div>

                  <div className="grid grid-cols-2 gap-6">
                    <div className="p-6 bg-emerald-500/5 border border-emerald-500/20 rounded-3xl">
                      <span className="text-[10px] font-black uppercase text-emerald-400 mb-2 block">Our Choice</span>
                      <p className="font-black text-2xl">{comparisonResult.winner}</p>
                    </div>
                    <div className="p-6 bg-indigo-500/5 border border-indigo-500/20 rounded-3xl">
                      <span className="text-[10px] font-black uppercase text-indigo-400 mb-2 block">Key Advantage</span>
                      <p className="text-sm font-bold text-slate-200">{comparisonResult.pros[0]}</p>
                    </div>
                  </div>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Sticky Comparison Bar */}
        <AnimatePresence>
          {compareList.length > 0 && (
            <motion.div 
              initial={{ y: 120, x: '-50%' }} animate={{ y: 0, x: '-50%' }} exit={{ y: 120, x: '-50%' }}
              className="fixed bottom-10 left-1/2 z-50 w-full max-w-lg px-4"
            >
              <div className="bg-black/60 backdrop-blur-3xl border border-white/10 rounded-[32px] p-5 shadow-3xl flex items-center justify-between">
                <div className="flex gap-4">
                  {compareList.map(p => (
                    <div key={p.id} className="relative group">
                      <div className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${p.color} flex items-center justify-center border border-white/20`}>
                        <Smartphone size={24} />
                      </div>
                      <button onClick={() => toggleCompare(p)} className="absolute -top-2 -right-2 bg-white text-black rounded-full p-1.5 shadow-xl hover:bg-red-500 hover:text-white transition-all">
                        <X size={12} />
                      </button>
                    </div>
                  ))}
                  {compareList.length < 2 && (
                    <div className="w-14 h-14 rounded-2xl border-2 border-dashed border-white/10 flex items-center justify-center text-slate-700">
                      <Plus size={24} />
                    </div>
                  )}
                </div>
                <button 
                  disabled={compareList.length < 2 || isComparing}
                  onClick={generateComparison}
                  className="bg-indigo-600 text-white px-10 py-4 rounded-2xl font-black text-xs uppercase tracking-[0.2em] hover:bg-indigo-500 transition-all disabled:opacity-10 shadow-xl shadow-indigo-500/20"
                >
                  {isComparing ? <Loader2 className="animate-spin" size={20} /> : "Compare"}
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}


















