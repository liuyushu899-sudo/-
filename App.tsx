import React, { useState, useCallback } from 'react';
import { Scene } from './components/Scene';
import { Overlay } from './components/Overlay';
import { TreeState, GeneratedWish } from './types';
import { generateLuxuryWish } from './services/geminiService';

const App: React.FC = () => {
  const [treeState, setTreeState] = useState<TreeState>(TreeState.SCATTERED);
  const [wish, setWish] = useState<GeneratedWish | null>(null);
  const [loading, setLoading] = useState(false);

  const handleToggle = useCallback(async () => {
    if (treeState === TreeState.SCATTERED) {
      // Transitioning to Tree
      setLoading(true);
      // Start the visual transition immediately
      setTreeState(TreeState.TREE_SHAPE);
      
      try {
        // Fetch the AI wish in parallel with the animation
        const generatedWish = await generateLuxuryWish();
        setWish(generatedWish);
      } catch (e) {
        console.error("Failed to generate wish", e);
      } finally {
        setLoading(false);
      }
    } else {
      // Transitioning to Scattered
      setTreeState(TreeState.SCATTERED);
      setWish(null);
    }
  }, [treeState]);

  return (
    <div className="relative w-full h-screen bg-slate-950 overflow-hidden">
      <Scene treeState={treeState} />
      <Overlay 
        treeState={treeState} 
        onToggle={handleToggle} 
        wish={wish}
        loading={loading}
      />
    </div>
  );
};

export default App;
