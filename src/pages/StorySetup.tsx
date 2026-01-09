import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useStory, CharacterTrait, Difficulty } from '@/hooks/useStory';
import { Genre, genreThemes } from '@/lib/genreThemes';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, ArrowRight, Sword, Rocket, Moon, Heart, Search, Sparkles } from 'lucide-react';
import { toast } from 'sonner';

const genreIcons: Record<Genre, React.ReactNode> = {
  fantasy: <Sword className="w-10 h-10" />,
  'sci-fi': <Rocket className="w-10 h-10" />,
  horror: <Moon className="w-10 h-10" />,
  romance: <Heart className="w-10 h-10" />,
  mystery: <Search className="w-10 h-10" />,
};

const traits: { value: CharacterTrait; label: string; description: string; emoji: string }[] = [
  { value: 'brave', label: 'Brave', description: 'Rushes into danger without hesitation', emoji: '🦁' },
  { value: 'cautious', label: 'Cautious', description: 'Carefully weighs every option', emoji: '🦉' },
  { value: 'rebellious', label: 'Rebellious', description: 'Challenges authority at every turn', emoji: '🔥' },
  { value: 'curious', label: 'Curious', description: 'Seeks knowledge above all else', emoji: '🔮' },
  { value: 'diplomatic', label: 'Diplomatic', description: 'Uses words to navigate conflicts', emoji: '🕊️' },
  { value: 'mysterious', label: 'Mysterious', description: 'Keeps secrets close', emoji: '🌙' },
];

const difficulties: { value: Difficulty; label: string; description: string }[] = [
  { value: 'casual', label: 'Casual', description: 'Forgiving, with chances to recover from mistakes' },
  { value: 'high-stakes', label: 'High Stakes', description: 'Permanent consequences, including death' },
];

type Step = 'genre' | 'character' | 'trait' | 'difficulty';

export default function StorySetup() {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const { createStory } = useStory();
  
  const [step, setStep] = useState<Step>('genre');
  const [selectedGenre, setSelectedGenre] = useState<Genre | null>(null);
  const [characterName, setCharacterName] = useState('');
  const [selectedTrait, setSelectedTrait] = useState<CharacterTrait | null>(null);
  const [selectedDifficulty, setSelectedDifficulty] = useState<Difficulty>('casual');
  const [isCreating, setIsCreating] = useState(false);

  // Redirect to auth if not logged in
  if (!authLoading && !user) {
    navigate('/auth');
    return null;
  }

  const steps: Step[] = ['genre', 'character', 'trait', 'difficulty'];
  const currentStepIndex = steps.indexOf(step);

  const canContinue = () => {
    switch (step) {
      case 'genre': return selectedGenre !== null;
      case 'character': return characterName.trim().length >= 2;
      case 'trait': return selectedTrait !== null;
      case 'difficulty': return true;
    }
  };

  const nextStep = () => {
    const nextIndex = currentStepIndex + 1;
    if (nextIndex < steps.length) {
      setStep(steps[nextIndex]);
    }
  };

  const prevStep = () => {
    const prevIndex = currentStepIndex - 1;
    if (prevIndex >= 0) {
      setStep(steps[prevIndex]);
    } else {
      navigate('/');
    }
  };

  const handleStartStory = async () => {
    if (!selectedGenre || !characterName || !selectedTrait) {
      toast.error('Please complete all steps');
      return;
    }

    setIsCreating(true);
    try {
      const story = await createStory(selectedGenre, characterName, selectedTrait, selectedDifficulty);
      if (story) {
        navigate(`/story/${story.id}`);
      }
    } finally {
      setIsCreating(false);
    }
  };

  const selectedGenreTheme = selectedGenre ? genreThemes[selectedGenre] : null;

  return (
    <div 
      className="min-h-screen transition-colors duration-500"
      style={{
        background: selectedGenreTheme 
          ? `linear-gradient(to bottom right, hsl(${selectedGenreTheme.colors.background}), hsl(${selectedGenreTheme.colors.secondary}))`
          : 'linear-gradient(to bottom right, hsl(222.2 84% 4.9%), hsl(280 50% 10%))'
      }}
    >
      <div className="max-w-4xl mx-auto px-6 py-12">
        {/* Progress Bar */}
        <div className="mb-12">
          <div className="flex items-center justify-between mb-4">
            <Button variant="ghost" onClick={prevStep} className="text-white/70 hover:text-white">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back
            </Button>
            <span className="text-white/50 text-sm">
              Step {currentStepIndex + 1} of {steps.length}
            </span>
          </div>
          <div className="h-2 bg-white/10 rounded-full overflow-hidden">
            <motion.div 
              className="h-full bg-gradient-to-r from-purple-500 to-pink-500"
              initial={{ width: 0 }}
              animate={{ width: `${((currentStepIndex + 1) / steps.length) * 100}%` }}
              transition={{ duration: 0.3 }}
            />
          </div>
        </div>

        <AnimatePresence mode="wait">
          {/* Genre Selection */}
          {step === 'genre' && (
            <motion.div
              key="genre"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.3 }}
            >
              <h1 className="text-4xl font-bold text-white text-center mb-4">
                Choose Your World
              </h1>
              <p className="text-white/60 text-center mb-12">
                Select the genre that calls to your spirit
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {(Object.keys(genreThemes) as Genre[]).map((genre) => {
                  const theme = genreThemes[genre];
                  const isSelected = selectedGenre === genre;
                  
                  return (
                    <motion.button
                      key={genre}
                      onClick={() => setSelectedGenre(genre)}
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      className={`relative p-8 rounded-2xl text-left transition-all ${
                        isSelected 
                          ? 'ring-2 ring-white shadow-2xl' 
                          : 'ring-1 ring-white/10 hover:ring-white/30'
                      }`}
                      style={{
                        background: `linear-gradient(135deg, hsl(${theme.colors.card}), hsl(${theme.colors.secondary}))`,
                      }}
                    >
                      {isSelected && (
                        <motion.div
                          initial={{ scale: 0 }}
                          animate={{ scale: 1 }}
                          className="absolute top-4 right-4"
                        >
                          <Sparkles className="w-6 h-6 text-amber-400" />
                        </motion.div>
                      )}
                      <div 
                        className="mb-4"
                        style={{ color: `hsl(${theme.colors.primary})` }}
                      >
                        {genreIcons[genre]}
                      </div>
                      <h3 className="text-2xl font-bold text-white mb-2">{theme.name}</h3>
                      <p className="text-white/60">{theme.description}</p>
                    </motion.button>
                  );
                })}
              </div>
            </motion.div>
          )}

          {/* Character Name */}
          {step === 'character' && (
            <motion.div
              key="character"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.3 }}
              className="max-w-xl mx-auto"
            >
              <h1 className="text-4xl font-bold text-white text-center mb-4">
                Name Your Hero
              </h1>
              <p className="text-white/60 text-center mb-12">
                What shall the chronicles call you?
              </p>

              <Card className="bg-white/5 border-white/10 backdrop-blur-sm">
                <CardContent className="pt-8">
                  <div className="space-y-4">
                    <Label htmlFor="name" className="text-white text-lg">Character Name</Label>
                    <Input
                      id="name"
                      type="text"
                      placeholder="Enter your name..."
                      value={characterName}
                      onChange={(e) => setCharacterName(e.target.value)}
                      className="text-2xl h-16 bg-white/10 border-white/20 text-white placeholder:text-white/30 text-center"
                      autoFocus
                    />
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}

          {/* Trait Selection */}
          {step === 'trait' && (
            <motion.div
              key="trait"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.3 }}
            >
              <h1 className="text-4xl font-bold text-white text-center mb-4">
                Define Your Spirit
              </h1>
              <p className="text-white/60 text-center mb-12">
                What drives {characterName}?
              </p>

              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                {traits.map((trait) => {
                  const isSelected = selectedTrait === trait.value;
                  
                  return (
                    <motion.button
                      key={trait.value}
                      onClick={() => setSelectedTrait(trait.value)}
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      className={`p-6 rounded-xl text-left transition-all ${
                        isSelected 
                          ? 'bg-white/20 ring-2 ring-white' 
                          : 'bg-white/5 ring-1 ring-white/10 hover:bg-white/10'
                      }`}
                    >
                      <span className="text-3xl mb-3 block">{trait.emoji}</span>
                      <h3 className="text-xl font-bold text-white mb-1">{trait.label}</h3>
                      <p className="text-white/50 text-sm">{trait.description}</p>
                    </motion.button>
                  );
                })}
              </div>
            </motion.div>
          )}

          {/* Difficulty Selection */}
          {step === 'difficulty' && (
            <motion.div
              key="difficulty"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.3 }}
              className="max-w-xl mx-auto"
            >
              <h1 className="text-4xl font-bold text-white text-center mb-4">
                Choose Your Fate
              </h1>
              <p className="text-white/60 text-center mb-12">
                How perilous should your journey be?
              </p>

              <div className="space-y-4">
                {difficulties.map((diff) => {
                  const isSelected = selectedDifficulty === diff.value;
                  
                  return (
                    <motion.button
                      key={diff.value}
                      onClick={() => setSelectedDifficulty(diff.value)}
                      whileHover={{ scale: 1.01 }}
                      whileTap={{ scale: 0.99 }}
                      className={`w-full p-6 rounded-xl text-left transition-all ${
                        isSelected 
                          ? 'bg-white/20 ring-2 ring-white' 
                          : 'bg-white/5 ring-1 ring-white/10 hover:bg-white/10'
                      }`}
                    >
                      <h3 className="text-xl font-bold text-white mb-1">{diff.label}</h3>
                      <p className="text-white/50">{diff.description}</p>
                    </motion.button>
                  );
                })}
              </div>

              {/* Summary */}
              <Card className="mt-8 bg-white/5 border-white/10">
                <CardHeader>
                  <CardTitle className="text-white">Your Adventure Awaits</CardTitle>
                  <CardDescription className="text-white/50">
                    Review your choices before beginning
                  </CardDescription>
                </CardHeader>
                <CardContent className="text-white/80 space-y-2">
                  <p><strong>Genre:</strong> {selectedGenre && genreThemes[selectedGenre].name}</p>
                  <p><strong>Character:</strong> {characterName}</p>
                  <p><strong>Trait:</strong> {selectedTrait && traits.find(t => t.value === selectedTrait)?.label}</p>
                  <p><strong>Difficulty:</strong> {difficulties.find(d => d.value === selectedDifficulty)?.label}</p>
                </CardContent>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Navigation */}
        <div className="flex justify-end mt-12">
          {step === 'difficulty' ? (
            <Button
              size="lg"
              onClick={handleStartStory}
              disabled={isCreating}
              className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-lg px-10"
            >
              {isCreating ? 'Creating...' : 'Begin Story'}
              <Sparkles className="w-5 h-5 ml-2" />
            </Button>
          ) : (
            <Button
              size="lg"
              onClick={nextStep}
              disabled={!canContinue()}
              className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-lg px-10"
            >
              Continue
              <ArrowRight className="w-5 h-5 ml-2" />
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
