import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { genreThemes, Genre } from '@/lib/genreThemes';
import { BookOpen, Sparkles, Sword, Rocket, Moon, Heart, Search, Play, User, LogOut } from 'lucide-react';
import { motion } from 'framer-motion';

const genreIcons: Record<Genre, React.ReactNode> = {
  fantasy: <Sword className="w-8 h-8" />,
  'sci-fi': <Rocket className="w-8 h-8" />,
  horror: <Moon className="w-8 h-8" />,
  romance: <Heart className="w-8 h-8" />,
  mystery: <Search className="w-8 h-8" />,
};

export default function Landing() {
  const navigate = useNavigate();
  const { user, signOut, loading } = useAuth();

  const handleStartStory = () => {
    if (user) {
      navigate('/setup');
    } else {
      navigate('/auth');
    }
  };

  const handleSignOut = async () => {
    await signOut();
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900/50 to-slate-900 text-white overflow-hidden">
      {/* Animated background */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl animate-pulse" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-pink-500/10 rounded-full blur-3xl animate-pulse delay-1000" />
      </div>

      {/* Navigation */}
      <nav className="relative z-10 flex items-center justify-between p-6 max-w-7xl mx-auto">
        <div className="flex items-center gap-2">
          <BookOpen className="w-8 h-8 text-purple-400" />
          <span className="text-xl font-bold">StoryForge</span>
        </div>
        
        {!loading && (
          <div className="flex items-center gap-4">
            {user ? (
              <>
                <Button 
                  variant="ghost" 
                  onClick={() => navigate('/library')}
                  className="text-slate-300 hover:text-white"
                >
                  My Stories
                </Button>
                <Button 
                  variant="ghost" 
                  onClick={handleSignOut}
                  className="text-slate-300 hover:text-white"
                >
                  <LogOut className="w-4 h-4 mr-2" />
                  Sign Out
                </Button>
              </>
            ) : (
              <Button 
                variant="ghost" 
                onClick={() => navigate('/auth')}
                className="text-slate-300 hover:text-white"
              >
                <User className="w-4 h-4 mr-2" />
                Sign In
              </Button>
            )}
          </div>
        )}
      </nav>

      {/* Hero Section */}
      <section className="relative z-10 max-w-7xl mx-auto px-6 pt-20 pb-32">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="text-center max-w-4xl mx-auto"
        >
          <div className="flex justify-center mb-6">
            <div className="relative">
              <BookOpen className="w-20 h-20 text-purple-400" />
              <Sparkles className="w-8 h-8 text-amber-400 absolute -top-2 -right-2 animate-pulse" />
            </div>
          </div>
          
          <h1 className="text-5xl md:text-7xl font-bold mb-6 bg-gradient-to-r from-purple-400 via-pink-400 to-amber-400 bg-clip-text text-transparent">
            Your Story Awaits
          </h1>
          
          <p className="text-xl md:text-2xl text-slate-300 mb-10 max-w-2xl mx-auto leading-relaxed">
            Step into immersive, AI-powered adventures where every choice shapes your destiny. 
            Become the hero of your own epic tale.
          </p>
          
          <Button 
            size="lg"
            onClick={handleStartStory}
            className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-lg px-10 py-6 rounded-full font-semibold shadow-2xl shadow-purple-500/25 hover:shadow-purple-500/40 transition-all"
          >
            <Play className="w-5 h-5 mr-2" />
            Begin Your Adventure
          </Button>
        </motion.div>

        {/* Genre Cards */}
        <motion.div 
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.3 }}
          className="grid grid-cols-2 md:grid-cols-5 gap-4 mt-24"
        >
          {(Object.keys(genreThemes) as Genre[]).map((genre, index) => {
            const theme = genreThemes[genre];
            return (
              <motion.div
                key={genre}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: 0.4 + index * 0.1 }}
                className="group cursor-pointer"
                onClick={handleStartStory}
              >
                <div 
                  className="relative p-6 rounded-2xl border border-white/10 bg-white/5 backdrop-blur-sm hover:bg-white/10 transition-all duration-300 hover:scale-105 hover:border-white/20"
                  style={{
                    boxShadow: `0 0 30px hsla(${theme.colors.primary}, 0.1)`,
                  }}
                >
                  <div 
                    className="mb-4 transition-transform group-hover:scale-110"
                    style={{ color: `hsl(${theme.colors.primary})` }}
                  >
                    {genreIcons[genre]}
                  </div>
                  <h3 className="font-bold text-lg mb-1">{theme.name}</h3>
                  <p className="text-sm text-slate-400 line-clamp-2">{theme.description}</p>
                </div>
              </motion.div>
            );
          })}
        </motion.div>
      </section>

      {/* Features Section */}
      <section className="relative z-10 bg-slate-900/50 py-24">
        <div className="max-w-7xl mx-auto px-6">
          <h2 className="text-3xl md:text-4xl font-bold text-center mb-16">
            How It Works
          </h2>
          
          <div className="grid md:grid-cols-3 gap-8">
            {[
              {
                title: 'Choose Your Path',
                description: 'Select a genre, name your character, and define their personality. Each choice matters.',
                icon: '🎭',
              },
              {
                title: 'Shape the Story',
                description: 'Make meaningful decisions that influence the plot, relationships, and your ultimate fate.',
                icon: '✨',
              },
              {
                title: 'Discover Endings',
                description: 'Unlock multiple endings based on your choices. Will you find the secret conclusion?',
                icon: '🏆',
              },
            ].map((feature, index) => (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.4, delay: index * 0.1 }}
                className="text-center p-8 rounded-2xl bg-white/5 border border-white/10"
              >
                <div className="text-5xl mb-4">{feature.icon}</div>
                <h3 className="text-xl font-bold mb-3">{feature.title}</h3>
                <p className="text-slate-400">{feature.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 py-8 text-center text-slate-500 text-sm">
        <p>Powered by AI storytelling magic ✨</p>
      </footer>
    </div>
  );
}
