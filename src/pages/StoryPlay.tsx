import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useStory, StoryChoice } from '@/hooks/useStory';
import { applyGenreTheme, genreThemes } from '@/lib/genreThemes';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, BookOpen, Loader2, Swords, Brain, Eye, Shield, Skull, Package, Zap, Users } from 'lucide-react';

const choiceTypeIcons: Record<string, React.ReactNode> = {
  diplomatic: <Brain className="w-4 h-4" />,
  aggressive: <Swords className="w-4 h-4" />,
  curious: <Eye className="w-4 h-4" />,
  cautious: <Shield className="w-4 h-4" />,
  deceptive: <Skull className="w-4 h-4" />,
};

const choiceTypeColors: Record<string, string> = {
  diplomatic: 'from-blue-500 to-cyan-500',
  aggressive: 'from-red-500 to-orange-500',
  curious: 'from-purple-500 to-pink-500',
  cautious: 'from-green-500 to-emerald-500',
  deceptive: 'from-gray-500 to-slate-500',
};

export default function StoryPlay() {
  const { storyId } = useParams<{ storyId: string }>();
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const { currentStory, isGenerating, streamingText, loadStory, generateNextScene, selectChoice } = useStory();
  const [showStats, setShowStats] = useState(false);
  const [isInitializing, setIsInitializing] = useState(true);

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/auth');
      return;
    }

    if (storyId && user) {
      const init = async () => {
        setIsInitializing(true);
        const story = await loadStory(storyId);
        if (story) {
          applyGenreTheme(story.genre);
          // If story has no scenes, generate the first one
          if (story.scenes.length === 0) {
            await generateNextScene(undefined, story);
          }
        }
        setIsInitializing(false);
      };
      init();
    }
  }, [storyId, user, authLoading]);

  if (authLoading || isInitializing) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <Loader2 className="w-12 h-12 animate-spin text-primary mx-auto mb-4" />
          <p className="text-muted-foreground">Loading your adventure...</p>
        </div>
      </div>
    );
  }

  if (!currentStory) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <p className="text-foreground mb-4">Story not found</p>
          <Button onClick={() => navigate('/')}>Return Home</Button>
        </div>
      </div>
    );
  }

  const theme = genreThemes[currentStory.genre];
  const currentScene = currentStory.scenes[currentStory.scenes.length - 1];
  const displayText = isGenerating ? streamingText : currentScene?.narrative || '';

  const handleChoiceSelect = async (choice: StoryChoice) => {
    await selectChoice(choice);
  };

  return (
    <div 
      className="min-h-screen transition-colors duration-500"
      style={{
        background: `linear-gradient(to bottom, hsl(${theme.colors.background}), hsl(${theme.colors.secondary}))`,
        fontFamily: theme.fontFamily,
      }}
    >
      {/* Header */}
      <header className="sticky top-0 z-50 backdrop-blur-md border-b border-white/10 bg-black/20">
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center justify-between">
          <Button 
            variant="ghost" 
            onClick={() => navigate('/library')}
            className="text-foreground hover:text-foreground/80"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Exit Story
          </Button>
          
          <div className="flex items-center gap-2 text-foreground">
            <BookOpen className="w-5 h-5" style={{ color: `hsl(${theme.colors.primary})` }} />
            <span className="font-medium">{currentStory.title}</span>
          </div>
          
          <Button
            variant="ghost"
            onClick={() => setShowStats(!showStats)}
            className="text-foreground hover:text-foreground/80"
          >
            Stats
          </Button>
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-4 py-8 flex gap-8">
        {/* Main Story Content */}
        <div className="flex-1">
          {/* Story Progress */}
          <div className="mb-6 flex items-center gap-4 text-sm text-muted">
            <span>Chapter {Math.ceil(currentStory.scenes.length / 3)} • Scene {currentStory.scenes.length}</span>
          </div>

          {/* Narrative Display */}
          <AnimatePresence mode="wait">
            <motion.div
              key={currentStory.scenes.length}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.5 }}
              className="mb-8"
            >
              <div 
                className="prose prose-invert max-w-none text-lg leading-relaxed"
                style={{ color: `hsl(${theme.colors.foreground})` }}
              >
                {displayText.split('\n').map((paragraph, i) => (
                  <p key={i} className="mb-4">
                    {paragraph}
                  </p>
                ))}
                {isGenerating && (
                  <span className="inline-block w-2 h-5 bg-current animate-pulse" />
                )}
              </div>
            </motion.div>
          </AnimatePresence>

          {/* Choices */}
          {!isGenerating && currentScene && currentScene.choices.length > 0 && !currentScene.selectedChoiceId && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.3 }}
              className="space-y-3"
            >
              <h3 className="text-muted text-sm uppercase tracking-wider mb-4">What do you do?</h3>
              {currentScene.choices.map((choice, index) => (
                <motion.button
                  key={choice.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.3, delay: 0.4 + index * 0.1 }}
                  onClick={() => handleChoiceSelect(choice)}
                  className="w-full text-left p-4 rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 transition-all group"
                >
                  <div className="flex items-start gap-3">
                    <div 
                      className={`p-2 rounded-lg bg-gradient-to-br ${choiceTypeColors[choice.type] || 'from-gray-500 to-gray-600'} opacity-80 group-hover:opacity-100 transition-opacity`}
                    >
                      {choiceTypeIcons[choice.type] || <Brain className="w-4 h-4" />}
                    </div>
                    <div>
                      <p className="text-foreground font-medium">{choice.text}</p>
                      <span className="text-xs text-muted capitalize">{choice.type}</span>
                    </div>
                  </div>
                </motion.button>
              ))}
            </motion.div>
          )}

          {/* Loading state for next scene */}
          {isGenerating && (
            <div className="flex items-center gap-3 text-muted mt-8">
              <Loader2 className="w-5 h-5 animate-spin" />
              <span>The story unfolds...</span>
            </div>
          )}
        </div>

        {/* Stats Panel */}
        <AnimatePresence>
          {showStats && (
            <motion.div
              initial={{ opacity: 0, x: 20, width: 0 }}
              animate={{ opacity: 1, x: 0, width: 280 }}
              exit={{ opacity: 0, x: 20, width: 0 }}
              transition={{ duration: 0.3 }}
              className="shrink-0"
            >
              <div className="sticky top-24 bg-white/5 backdrop-blur-sm rounded-2xl border border-white/10 p-6 space-y-6">
                <h3 className="text-foreground font-bold flex items-center gap-2">
                  <Users className="w-5 h-5" style={{ color: `hsl(${theme.colors.primary})` }} />
                  {currentStory.characterName}
                </h3>
                
                {/* Main Stats */}
                <div className="space-y-4">
                  <div>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-muted">Reputation</span>
                      <span className="text-foreground">{currentStory.stats.reputation}</span>
                    </div>
                    <Progress value={currentStory.stats.reputation} className="h-2" />
                  </div>
                  <div>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-muted">Morality</span>
                      <span className="text-foreground">{currentStory.stats.morality}</span>
                    </div>
                    <Progress value={currentStory.stats.morality} className="h-2" />
                  </div>
                  <div>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-muted">Power</span>
                      <span className="text-foreground">{currentStory.stats.power}</span>
                    </div>
                    <Progress value={currentStory.stats.power} className="h-2" />
                  </div>
                </div>

                {/* Inventory */}
                {currentStory.stats.inventory.length > 0 && (
                  <div>
                    <h4 className="text-muted text-sm flex items-center gap-2 mb-2">
                      <Package className="w-4 h-4" /> Inventory
                    </h4>
                    <div className="flex flex-wrap gap-2">
                      {currentStory.stats.inventory.map((item, i) => (
                        <span key={i} className="px-2 py-1 rounded-md bg-white/10 text-foreground text-xs">
                          {item}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Abilities */}
                {currentStory.stats.abilities.length > 0 && (
                  <div>
                    <h4 className="text-muted text-sm flex items-center gap-2 mb-2">
                      <Zap className="w-4 h-4" /> Abilities
                    </h4>
                    <div className="flex flex-wrap gap-2">
                      {currentStory.stats.abilities.map((ability, i) => (
                        <span key={i} className="px-2 py-1 rounded-md bg-white/10 text-foreground text-xs">
                          {ability}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Relationships */}
                {Object.keys(currentStory.stats.relationships).length > 0 && (
                  <div>
                    <h4 className="text-muted text-sm flex items-center gap-2 mb-2">
                      <Users className="w-4 h-4" /> Relationships
                    </h4>
                    <div className="space-y-2">
                      {Object.entries(currentStory.stats.relationships).map(([name, value]) => (
                        <div key={name}>
                          <div className="flex justify-between text-xs mb-1">
                            <span className="text-foreground">{name}</span>
                            <span className="text-muted">{value > 50 ? 'Friendly' : value < 50 ? 'Hostile' : 'Neutral'}</span>
                          </div>
                          <Progress value={value} className="h-1" />
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
