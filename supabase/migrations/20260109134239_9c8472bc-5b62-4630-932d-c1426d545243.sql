-- Create enum for genres
CREATE TYPE public.story_genre AS ENUM ('fantasy', 'sci-fi', 'horror', 'romance', 'mystery');

-- Create enum for difficulty levels
CREATE TYPE public.story_difficulty AS ENUM ('casual', 'high-stakes');

-- Create enum for character traits
CREATE TYPE public.character_trait AS ENUM ('brave', 'cautious', 'rebellious', 'curious', 'diplomatic', 'mysterious');

-- Create profiles table for user data
CREATE TABLE public.profiles (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
    display_name TEXT,
    avatar_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create stories table
CREATE TABLE public.stories (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    title TEXT NOT NULL DEFAULT 'Untitled Story',
    genre story_genre NOT NULL,
    difficulty story_difficulty NOT NULL DEFAULT 'casual',
    character_name TEXT NOT NULL,
    character_trait character_trait NOT NULL,
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed', 'abandoned')),
    ending_type TEXT CHECK (ending_type IN ('good', 'bad', 'ambiguous', 'secret')),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create story_scenes table to store each scene/turn
CREATE TABLE public.story_scenes (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    story_id UUID NOT NULL REFERENCES public.stories(id) ON DELETE CASCADE,
    scene_number INTEGER NOT NULL,
    narrative_content TEXT NOT NULL,
    choices JSONB, -- Array of choice objects: {id, text, type}
    selected_choice_id TEXT, -- The id of the choice user selected
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    UNIQUE(story_id, scene_number)
);

-- Create character_stats table for tracking stats during story
CREATE TABLE public.character_stats (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    story_id UUID NOT NULL UNIQUE REFERENCES public.stories(id) ON DELETE CASCADE,
    reputation INTEGER NOT NULL DEFAULT 50 CHECK (reputation >= 0 AND reputation <= 100),
    morality INTEGER NOT NULL DEFAULT 50 CHECK (morality >= 0 AND morality <= 100),
    power INTEGER NOT NULL DEFAULT 10 CHECK (power >= 0 AND power <= 100),
    relationships JSONB NOT NULL DEFAULT '{}', -- {characterName: trustLevel}
    inventory JSONB NOT NULL DEFAULT '[]', -- Array of items
    abilities JSONB NOT NULL DEFAULT '[]', -- Array of abilities
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.story_scenes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.character_stats ENABLE ROW LEVEL SECURITY;

-- Profiles policies
CREATE POLICY "Users can view their own profile" 
ON public.profiles FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can update their own profile" 
ON public.profiles FOR UPDATE 
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own profile" 
ON public.profiles FOR INSERT 
WITH CHECK (auth.uid() = user_id);

-- Stories policies
CREATE POLICY "Users can view their own stories" 
ON public.stories FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own stories" 
ON public.stories FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own stories" 
ON public.stories FOR UPDATE 
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own stories" 
ON public.stories FOR DELETE 
USING (auth.uid() = user_id);

-- Story scenes policies
CREATE POLICY "Users can view scenes from their stories" 
ON public.story_scenes FOR SELECT 
USING (EXISTS (
    SELECT 1 FROM public.stories 
    WHERE stories.id = story_scenes.story_id 
    AND stories.user_id = auth.uid()
));

CREATE POLICY "Users can create scenes for their stories" 
ON public.story_scenes FOR INSERT 
WITH CHECK (EXISTS (
    SELECT 1 FROM public.stories 
    WHERE stories.id = story_scenes.story_id 
    AND stories.user_id = auth.uid()
));

CREATE POLICY "Users can update scenes from their stories" 
ON public.story_scenes FOR UPDATE 
USING (EXISTS (
    SELECT 1 FROM public.stories 
    WHERE stories.id = story_scenes.story_id 
    AND stories.user_id = auth.uid()
));

-- Character stats policies
CREATE POLICY "Users can view stats from their stories" 
ON public.character_stats FOR SELECT 
USING (EXISTS (
    SELECT 1 FROM public.stories 
    WHERE stories.id = character_stats.story_id 
    AND stories.user_id = auth.uid()
));

CREATE POLICY "Users can create stats for their stories" 
ON public.character_stats FOR INSERT 
WITH CHECK (EXISTS (
    SELECT 1 FROM public.stories 
    WHERE stories.id = character_stats.story_id 
    AND stories.user_id = auth.uid()
));

CREATE POLICY "Users can update stats from their stories" 
ON public.character_stats FOR UPDATE 
USING (EXISTS (
    SELECT 1 FROM public.stories 
    WHERE stories.id = character_stats.story_id 
    AND stories.user_id = auth.uid()
));

-- Create function to update timestamps
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- Create triggers for automatic timestamp updates
CREATE TRIGGER update_profiles_updated_at
BEFORE UPDATE ON public.profiles
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_stories_updated_at
BEFORE UPDATE ON public.stories
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_character_stats_updated_at
BEFORE UPDATE ON public.character_stats
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Create function to auto-create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.profiles (user_id, display_name)
    VALUES (NEW.id, NEW.raw_user_meta_data->>'display_name');
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Create trigger for new user signup
CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW
EXECUTE FUNCTION public.handle_new_user();