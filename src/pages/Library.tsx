import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Genre, genreThemes } from '@/lib/genreThemes';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { motion } from 'framer-motion';
import { BookOpen, Plus, Play, Trash2, Clock, Sword, Rocket, Moon, Heart, Search, ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';
import { format } from 'date-fns';

interface StoryPreview {
  id: string;
  title: string;
  genre: Genre;
  character_name: string;
  status: string;
  created_at: string;
  updated_at: string;
}

const genreIcons: Record<Genre, React.ReactNode> = {
  fantasy: <Sword className="w-5 h-5" />,
  'sci-fi': <Rocket className="w-5 h-5" />,
  horror: <Moon className="w-5 h-5" />,
  romance: <Heart className="w-5 h-5" />,
  mystery: <Search className="w-5 h-5" />,
};

export default function Library() {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const [stories, setStories] = useState<StoryPreview[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/auth');
      return;
    }

    if (user) {
      loadStories();
    }
  }, [user, authLoading]);

  const loadStories = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('stories')
      .select('id, title, genre, character_name, status, created_at, updated_at')
      .order('updated_at', { ascending: false });

    if (error) {
      toast.error('Failed to load stories');
      console.error(error);
    } else {
      setStories(data as StoryPreview[]);
    }
    setLoading(false);
  };

  const deleteStory = async (storyId: string) => {
    const { error } = await supabase
      .from('stories')
      .delete()
      .eq('id', storyId);

    if (error) {
      toast.error('Failed to delete story');
    } else {
      toast.success('Story deleted');
      setStories(stories.filter(s => s.id !== storyId));
    }
  };

  if (authLoading || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 via-purple-900/50 to-slate-900">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-purple-500" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900/50 to-slate-900 text-white">
      <div className="max-w-6xl mx-auto px-6 py-12">
        {/* Header */}
        <div className="flex items-center justify-between mb-12">
          <div className="flex items-center gap-4">
            <Button 
              variant="ghost" 
              onClick={() => navigate('/')}
              className="text-white/70 hover:text-white"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Home
            </Button>
            <div>
              <h1 className="text-3xl font-bold flex items-center gap-3">
                <BookOpen className="w-8 h-8 text-purple-400" />
                Your Stories
              </h1>
              <p className="text-slate-400 mt-1">Continue your adventures or start a new one</p>
            </div>
          </div>
          
          <Button 
            onClick={() => navigate('/setup')}
            className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700"
          >
            <Plus className="w-4 h-4 mr-2" />
            New Story
          </Button>
        </div>

        {/* Stories Grid */}
        {stories.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center py-24"
          >
            <BookOpen className="w-16 h-16 text-slate-600 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-slate-400 mb-2">No Stories Yet</h2>
            <p className="text-slate-500 mb-8">Your adventures await! Start your first story.</p>
            <Button 
              onClick={() => navigate('/setup')}
              className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700"
            >
              <Plus className="w-4 h-4 mr-2" />
              Create Your First Story
            </Button>
          </motion.div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {stories.map((story, index) => {
              const theme = genreThemes[story.genre];
              
              return (
                <motion.div
                  key={story.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, delay: index * 0.1 }}
                >
                  <Card 
                    className="h-full border-white/10 bg-white/5 backdrop-blur-sm hover:bg-white/10 transition-all cursor-pointer group"
                    onClick={() => navigate(`/story/${story.id}`)}
                  >
                    <CardHeader>
                      <div className="flex items-start justify-between">
                        <div 
                          className="p-2 rounded-lg"
                          style={{ 
                            background: `linear-gradient(135deg, hsl(${theme.colors.primary}), hsl(${theme.colors.accent}))`,
                          }}
                        >
                          {genreIcons[story.genre]}
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            deleteStory(story.id);
                          }}
                          className="opacity-0 group-hover:opacity-100 transition-opacity text-red-400 hover:text-red-300 hover:bg-red-500/10"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                      <CardTitle className="text-white mt-4">{story.title}</CardTitle>
                      <CardDescription className="text-slate-400">
                        Playing as <span className="text-white">{story.character_name}</span>
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="flex items-center justify-between text-sm">
                        <span 
                          className="px-2 py-1 rounded-full text-xs"
                          style={{
                            background: `hsl(${theme.colors.primary} / 0.2)`,
                            color: `hsl(${theme.colors.primary})`,
                          }}
                        >
                          {theme.name}
                        </span>
                        <span className="text-slate-500 flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {format(new Date(story.updated_at), 'MMM d, yyyy')}
                        </span>
                      </div>
                      
                      <Button 
                        className="w-full mt-4 bg-white/10 hover:bg-white/20 text-white"
                        onClick={(e) => {
                          e.stopPropagation();
                          navigate(`/story/${story.id}`);
                        }}
                      >
                        <Play className="w-4 h-4 mr-2" />
                        {story.status === 'active' ? 'Continue' : 'View'}
                      </Button>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
