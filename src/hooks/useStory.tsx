import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Genre } from '@/lib/genreThemes';
import { toast } from 'sonner';

export type CharacterTrait = 'brave' | 'cautious' | 'rebellious' | 'curious' | 'diplomatic' | 'mysterious';
export type Difficulty = 'casual' | 'high-stakes';

export interface StoryChoice {
  id: string;
  text: string;
  type: 'diplomatic' | 'aggressive' | 'curious' | 'cautious' | 'deceptive';
}

export interface StoryScene {
  narrative: string;
  choices: StoryChoice[];
  selectedChoiceId?: string;
}

export interface CharacterStats {
  reputation: number;
  morality: number;
  power: number;
  relationships: Record<string, number>;
  inventory: string[];
  abilities: string[];
}

export interface Story {
  id: string;
  title: string;
  genre: Genre;
  difficulty: Difficulty;
  characterName: string;
  characterTrait: CharacterTrait;
  status: 'active' | 'completed' | 'abandoned';
  scenes: StoryScene[];
  stats: CharacterStats;
}

const STORY_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/story-engine`;

export function useStory() {
  const [currentStory, setCurrentStory] = useState<Story | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [streamingText, setStreamingText] = useState('');

  const createStory = async (
    genre: Genre,
    characterName: string,
    characterTrait: CharacterTrait,
    difficulty: Difficulty
  ) => {
    const { data: userData } = await supabase.auth.getUser();
    if (!userData.user) {
      toast.error('Please sign in to create a story');
      return null;
    }

    // Create story in database
    const { data: storyData, error: storyError } = await supabase
      .from('stories')
      .insert({
        user_id: userData.user.id,
        genre,
        difficulty,
        character_name: characterName,
        character_trait: characterTrait,
        title: `${characterName}'s ${genre.charAt(0).toUpperCase() + genre.slice(1)} Adventure`,
      })
      .select()
      .single();

    if (storyError) {
      toast.error('Failed to create story');
      console.error(storyError);
      return null;
    }

    // Create initial stats
    const { error: statsError } = await supabase
      .from('character_stats')
      .insert({
        story_id: storyData.id,
      });

    if (statsError) {
      console.error('Failed to create stats:', statsError);
    }

    const newStory: Story = {
      id: storyData.id,
      title: storyData.title,
      genre: storyData.genre as Genre,
      difficulty: storyData.difficulty as Difficulty,
      characterName: storyData.character_name,
      characterTrait: storyData.character_trait as CharacterTrait,
      status: 'active',
      scenes: [],
      stats: {
        reputation: 50,
        morality: 50,
        power: 10,
        relationships: {},
        inventory: [],
        abilities: [],
      },
    };

    setCurrentStory(newStory);
    return newStory;
  };

  const generateNextScene = async (selectedChoice?: string, storyOverride?: Story) => {
    const story = storyOverride || currentStory;
    if (!story) return;

    setIsGenerating(true);
    setStreamingText('');

    try {
      const context = {
        genre: story.genre,
        characterName: story.characterName,
        characterTrait: story.characterTrait,
        difficulty: story.difficulty,
        previousScenes: story.scenes.map((scene) => ({
          narrative: scene.narrative,
          selectedChoice: scene.selectedChoiceId 
            ? scene.choices.find(c => c.id === scene.selectedChoiceId)?.text 
            : undefined,
        })),
        stats: story.stats,
      };

      // Add selected choice to the last scene
      if (selectedChoice && story.scenes.length > 0) {
        context.previousScenes[context.previousScenes.length - 1].selectedChoice = selectedChoice;
      }

      const resp = await fetch(STORY_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        },
        body: JSON.stringify({ context }),
      });

      if (!resp.ok) {
        const errorData = await resp.json().catch(() => ({}));
        if (resp.status === 429) {
          toast.error('Rate limit reached. Please wait a moment and try again.');
        } else if (resp.status === 402) {
          toast.error('AI credits exhausted. Please add credits to continue.');
        } else {
          toast.error(errorData.error || 'Failed to generate story');
        }
        setIsGenerating(false);
        return;
      }

      if (!resp.body) {
        throw new Error('No response body');
      }

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let textBuffer = '';
      let fullText = '';
      let streamDone = false;

      while (!streamDone) {
        const { done, value } = await reader.read();
        if (done) break;
        textBuffer += decoder.decode(value, { stream: true });

        let newlineIndex: number;
        while ((newlineIndex = textBuffer.indexOf('\n')) !== -1) {
          let line = textBuffer.slice(0, newlineIndex);
          textBuffer = textBuffer.slice(newlineIndex + 1);

          if (line.endsWith('\r')) line = line.slice(0, -1);
          if (line.startsWith(':') || line.trim() === '') continue;
          if (!line.startsWith('data: ')) continue;

          const jsonStr = line.slice(6).trim();
          if (jsonStr === '[DONE]') {
            streamDone = true;
            break;
          }

          try {
            const parsed = JSON.parse(jsonStr);
            const content = parsed.choices?.[0]?.delta?.content as string | undefined;
            if (content) {
              fullText += content;
              setStreamingText(fullText);
            }
          } catch {
            textBuffer = line + '\n' + textBuffer;
            break;
          }
        }
      }

      // Parse the completed response
      const { narrative, choices, statChanges } = parseStoryResponse(fullText);

      // Save scene to database
      const sceneNumber = story.scenes.length + 1;
      await supabase.from('story_scenes').insert({
        story_id: story.id,
        scene_number: sceneNumber,
        narrative_content: narrative,
        choices: JSON.parse(JSON.stringify(choices)),
      });

      // Update stats if there are changes
      if (statChanges) {
        const newStats = { ...story.stats };
        if (statChanges.reputation !== undefined) newStats.reputation = Math.max(0, Math.min(100, newStats.reputation + statChanges.reputation));
        if (statChanges.morality !== undefined) newStats.morality = Math.max(0, Math.min(100, newStats.morality + statChanges.morality));
        if (statChanges.power !== undefined) newStats.power = Math.max(0, Math.min(100, newStats.power + statChanges.power));
        if (statChanges.newRelationship) {
          newStats.relationships[statChanges.newRelationship.name] = statChanges.newRelationship.value;
        }
        if (statChanges.newItem) newStats.inventory.push(statChanges.newItem);
        if (statChanges.newAbility) newStats.abilities.push(statChanges.newAbility);

        await supabase.from('character_stats').update({
          reputation: newStats.reputation,
          morality: newStats.morality,
          power: newStats.power,
          relationships: newStats.relationships,
          inventory: newStats.inventory,
          abilities: newStats.abilities,
        }).eq('story_id', story.id);

        setCurrentStory((prev) => prev ? { ...prev, stats: newStats } : null);
      }

      // Update local state with new scene
      const newScene: StoryScene = {
        narrative,
        choices,
      };

      setCurrentStory((prev) => {
        if (!prev) return null;
        const updatedScenes = [...prev.scenes];
        
        // If there's a selected choice, update the previous scene
        if (selectedChoice && updatedScenes.length > 0) {
          const lastScene = updatedScenes[updatedScenes.length - 1];
          const choiceId = lastScene.choices.find(c => c.text === selectedChoice)?.id;
          updatedScenes[updatedScenes.length - 1] = { ...lastScene, selectedChoiceId: choiceId };
        }
        
        return { ...prev, scenes: [...updatedScenes, newScene] };
      });

    } catch (error) {
      console.error('Story generation error:', error);
      toast.error('Failed to generate story. Please try again.');
    } finally {
      setIsGenerating(false);
      setStreamingText('');
    }
  };

  const selectChoice = async (choice: StoryChoice) => {
    if (!currentStory) return;

    // Update the current scene with the selected choice in the database
    const currentSceneNumber = currentStory.scenes.length;
    await supabase.from('story_scenes').update({
      selected_choice_id: choice.id,
    }).eq('story_id', currentStory.id).eq('scene_number', currentSceneNumber);

    // Generate the next scene
    await generateNextScene(choice.text);
  };

  const loadStory = async (storyId: string) => {
    const { data: storyData, error: storyError } = await supabase
      .from('stories')
      .select('*')
      .eq('id', storyId)
      .single();

    if (storyError) {
      toast.error('Failed to load story');
      return null;
    }

    const { data: scenesData } = await supabase
      .from('story_scenes')
      .select('*')
      .eq('story_id', storyId)
      .order('scene_number');

    const { data: statsData } = await supabase
      .from('character_stats')
      .select('*')
      .eq('story_id', storyId)
      .single();

    const story: Story = {
      id: storyData.id,
      title: storyData.title,
      genre: storyData.genre as Genre,
      difficulty: storyData.difficulty as Difficulty,
      characterName: storyData.character_name,
      characterTrait: storyData.character_trait as CharacterTrait,
      status: storyData.status as 'active' | 'completed' | 'abandoned',
      scenes: (scenesData || []).map((scene) => ({
        narrative: scene.narrative_content,
        choices: (scene.choices as unknown as StoryChoice[]) || [],
        selectedChoiceId: scene.selected_choice_id || undefined,
      })),
      stats: statsData ? {
        reputation: statsData.reputation,
        morality: statsData.morality,
        power: statsData.power,
        relationships: (statsData.relationships as Record<string, number>) || {},
        inventory: (statsData.inventory as string[]) || [],
        abilities: (statsData.abilities as string[]) || [],
      } : {
        reputation: 50,
        morality: 50,
        power: 10,
        relationships: {},
        inventory: [],
        abilities: [],
      },
    };

    setCurrentStory(story);
    return story;
  };

  return {
    currentStory,
    isGenerating,
    streamingText,
    createStory,
    generateNextScene,
    selectChoice,
    loadStory,
    setCurrentStory,
  };
}

function parseStoryResponse(text: string): {
  narrative: string;
  choices: StoryChoice[];
  statChanges?: {
    reputation?: number;
    morality?: number;
    power?: number;
    newRelationship?: { name: string; value: number };
    newItem?: string;
    newAbility?: string;
  };
} {
  // Try to extract choices JSON from the end of the text
  const choicesMatch = text.match(/\{"choices":\s*\[[\s\S]*?\]\}/);
  const statChangesMatch = text.match(/\{"statChanges":\s*\{[\s\S]*?\}\}/);

  let narrative = text;
  let choices: StoryChoice[] = [];
  let statChanges;

  if (choicesMatch) {
    try {
      const parsed = JSON.parse(choicesMatch[0]);
      choices = parsed.choices;
      narrative = text.replace(choicesMatch[0], '').trim();
    } catch (e) {
      console.error('Failed to parse choices:', e);
    }
  }

  if (statChangesMatch) {
    try {
      const parsed = JSON.parse(statChangesMatch[0]);
      statChanges = parsed.statChanges;
      narrative = narrative.replace(statChangesMatch[0], '').trim();
    } catch (e) {
      console.error('Failed to parse stat changes:', e);
    }
  }

  // If no choices found, create default ones
  if (choices.length === 0) {
    choices = [
      { id: '1', text: 'Proceed cautiously', type: 'cautious' },
      { id: '2', text: 'Take decisive action', type: 'aggressive' },
      { id: '3', text: 'Investigate further', type: 'curious' },
    ];
  }

  return { narrative, choices, statChanges };
}
