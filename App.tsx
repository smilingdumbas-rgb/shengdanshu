import React, { useState, Suspense } from 'react';
import Scene from './components/Scene';
import UI from './components/UI';
import { TreeMorphState } from './types';

const Loader = () => (
  <div className="absolute inset-0 flex items-center justify-center bg-[#01140e] z-50">
    <div className="flex flex-col items-center space-y-4">
      <div className="w-16 h-16 border-2 border-arix-gold border-t-transparent rounded-full animate-spin"></div>
      <span className="font-serif text-arix-gold text-lg tracking-widest animate-pulse">LOADING</span>
    </div>
  </div>
);

const App: React.FC = () => {
  const [treeState, setTreeState] = useState<TreeMorphState>(TreeMorphState.TREE_SHAPE);

  return (
    <div className="relative w-full h-screen bg-arix-dark overflow-hidden">
      <UI currentState={treeState} onToggle={setTreeState} />
      
      <Suspense fallback={<Loader />}>
        <Scene treeState={treeState} />
      </Suspense>
      
      {/* Texture overlay for film grain feel (optional CSS addition) */}
      <div className="absolute inset-0 pointer-events-none opacity-[0.03] mix-blend-overlay z-20"
           style={{ backgroundImage: `url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0IiBoZWlnaHQ9IjQiPgo8cmVjdCB3aWR0aD0iNCIgaGVpZ2h0PSI0IiBmaWxsPSIjZmZmIi8+CjxyZWN0IHdpZHRoPSIxIiBoZWlnaHQ9IjEiIGZpbGw9IiMwMDAiLz4KPC9zdmc+')` }}>
      </div>
    </div>
  );
};

export default App;