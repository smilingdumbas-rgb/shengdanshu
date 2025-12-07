import React from 'react';
import { TreeMorphState } from '../types';

interface UIProps {
  currentState: TreeMorphState;
  onToggle: (newState: TreeMorphState) => void;
}

const UI: React.FC<UIProps> = ({ currentState, onToggle }) => {
  return (
    <div className="absolute inset-0 pointer-events-none flex flex-col justify-between p-8 md:p-12 z-10">
      
      {/* Header */}
      <header className="flex flex-col items-center md:items-start text-arix-gold space-y-2 animate-fade-in">
        <h1 className="font-serif text-4xl md:text-5xl tracking-widest uppercase drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]">
          Arix
        </h1>
        <div className="h-px w-24 bg-gradient-to-r from-transparent via-arix-gold to-transparent"></div>
        <p className="font-sans text-xs md:text-sm tracking-[0.3em] text-arix-gold-light opacity-80 uppercase">
          Signature Collection
        </p>
      </header>

      {/* Controls */}
      <footer className="flex flex-col items-center space-y-6 pointer-events-auto">
        <div className="flex space-x-8 bg-black/40 backdrop-blur-md px-8 py-4 rounded-full border border-arix-gold/20 shadow-2xl transition-all duration-500 hover:border-arix-gold/50">
          <button 
            onClick={() => onToggle(TreeMorphState.SCATTERED)}
            className={`
              relative group font-sans text-sm tracking-widest uppercase transition-all duration-500
              ${currentState === TreeMorphState.SCATTERED ? 'text-arix-gold' : 'text-gray-400 hover:text-white'}
            `}
          >
            <span className="relative z-10">Chaos</span>
            {currentState === TreeMorphState.SCATTERED && (
              <span className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-1 h-1 bg-arix-gold rounded-full shadow-[0_0_8px_2px_rgba(212,175,55,0.8)]"></span>
            )}
          </button>

          <div className="w-px h-5 bg-white/10 self-center"></div>

          <button 
            onClick={() => onToggle(TreeMorphState.TREE_SHAPE)}
            className={`
              relative group font-sans text-sm tracking-widest uppercase transition-all duration-500
              ${currentState === TreeMorphState.TREE_SHAPE ? 'text-arix-gold' : 'text-gray-400 hover:text-white'}
            `}
          >
            <span className="relative z-10">Order</span>
            {currentState === TreeMorphState.TREE_SHAPE && (
              <span className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-1 h-1 bg-arix-gold rounded-full shadow-[0_0_8px_2px_rgba(212,175,55,0.8)]"></span>
            )}
          </button>
        </div>

        <p className="font-serif italic text-white/30 text-sm">
          "The magic is in the gathering."
        </p>
      </footer>
    </div>
  );
};

export default UI;