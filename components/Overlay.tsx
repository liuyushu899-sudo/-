import React from 'react';
import { TreeState, GeneratedWish } from '../types';

interface OverlayProps {
  treeState: TreeState;
  onToggle: () => void;
  wish: GeneratedWish | null;
  loading: boolean;
}

export const Overlay: React.FC<OverlayProps> = ({ treeState, onToggle, wish, loading }) => {
  const isScattered = treeState === TreeState.SCATTERED;

  return (
    <div className="absolute inset-0 pointer-events-none flex flex-col items-center justify-between z-20 overflow-hidden">
      
      {/* Top Brand Bar */}
      <div className="w-full flex flex-col items-center pt-10 animate-fade-in">
        <div className="h-[1px] w-24 bg-gradient-to-r from-transparent via-gold-400 to-transparent mb-4"></div>
        <h1 className="font-serif text-3xl md:text-5xl tracking-[0.25em] text-transparent bg-clip-text bg-gradient-to-b from-gold-300 to-gold-600 drop-shadow-sm uppercase">
          Arix Signature
        </h1>
        <p className="text-emerald-500/80 text-xs tracking-[0.4em] mt-3 uppercase font-light">
          Holidays 2024 Collection
        </p>
      </div>

      {/* Center Message - The "Wish" */}
      <div className="flex-1 flex items-center justify-center w-full px-6">
         <div className={`transition-all duration-1000 transform ${wish && !isScattered ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'}`}>
           {wish && (
             <div className="max-w-xl text-center">
                 {/* Decorative top element */}
                 <div className="flex justify-center mb-6">
                    <span className="text-gold-500 text-2xl">✦</span>
                 </div>
                 
                 <h2 className="text-3xl md:text-4xl font-serif text-white mb-6 leading-tight drop-shadow-md">
                   {wish.title}
                 </h2>
                 <p className="text-gold-200/90 font-serif italic text-xl md:text-2xl leading-relaxed tracking-wide">
                    &ldquo;{wish.message}&rdquo;
                 </p>
                 
                 {/* Decorative bottom element */}
                 <div className="w-16 h-[1px] bg-gold-500/50 mx-auto mt-8"></div>
             </div>
           )}
         </div>
      </div>

      {/* Bottom Controls */}
      <div className="pointer-events-auto pb-12 flex flex-col items-center gap-6 w-full animate-fade-in">
        
        {/* Main Action Button */}
        <button
          onClick={onToggle}
          disabled={loading}
          className="group relative px-10 py-4 bg-transparent transition-all duration-500"
        >
          {/* Button Borders */}
          <div className="absolute inset-0 border border-gold-600/30 skew-x-12 transition-all duration-500 group-hover:skew-x-0 group-hover:border-gold-400/80 group-hover:bg-gold-900/10"></div>
          <div className="absolute inset-0 border border-gold-600/30 -skew-x-12 transition-all duration-500 group-hover:skew-x-0 group-hover:border-gold-400/80"></div>
          
          {/* Loading Fill */}
          <div className={`absolute bottom-0 left-0 h-[2px] bg-gold-400 transition-all duration-[2000ms] ease-out ${loading ? 'w-full' : 'w-0'}`}></div>

          <span className="relative font-serif text-gold-200 tracking-[0.2em] uppercase text-sm font-semibold group-hover:text-white transition-colors">
            {loading 
              ? 'Weaving Magic...' 
              : isScattered 
                ? 'Assemble The Tree' 
                : 'Return to Stardust'
            }
          </span>
        </button>

        {/* Footer Info */}
        <div className="flex flex-col items-center gap-1 opacity-40 hover:opacity-80 transition-opacity duration-300">
           <div className="text-[10px] text-emerald-100 font-sans tracking-[0.3em] uppercase">
              Interactive 3D Experience
           </div>
           <div className="text-[10px] text-gold-500 font-sans">
              POWERED BY GEMINI
           </div>
        </div>
      </div>
    </div>
  );
};