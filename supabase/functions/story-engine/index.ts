import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface StoryContext {
  genre: string;
  characterName: string;
  characterTrait: string;
  difficulty: string;
  previousScenes: Array<{
    narrative: string;
    selectedChoice?: string;
  }>;
  stats: {
    reputation: number;
    morality: number;
    power: number;
    relationships: Record<string, number>;
    inventory: string[];
    abilities: string[];
  };
}

const genreStyles = {
  fantasy: {
    tone: "epic and mystical with magic woven through the narrative",
    setting: "a realm of ancient kingdoms, enchanted forests, and powerful sorcery",
    themes: "honor, destiny, and the battle between light and darkness",
  },
  "sci-fi": {
    tone: "sleek and technological with a sense of wonder and danger",
    setting: "a future of starships, alien civilizations, and advanced technology",
    themes: "humanity's place in the cosmos, the ethics of progress, and survival",
  },
  horror: {
    tone: "tense and atmospheric with creeping dread",
    setting: "a world where darkness hides unspeakable terrors",
    themes: "survival, sanity, and facing the unknown",
  },
  romance: {
    tone: "emotionally rich with tension and connection",
    setting: "a world where hearts intertwine amid life's complexities",
    themes: "love, vulnerability, and the courage to open one's heart",
  },
  mystery: {
    tone: "intriguing and suspenseful with hidden truths",
    setting: "a world of secrets, clues, and dangerous revelations",
    themes: "truth, deception, and the pursuit of justice",
  },
};

const traitDescriptions = {
  brave: "rushes into danger without hesitation, inspiring others with courage",
  cautious: "carefully weighs every option, rarely acting without a plan",
  rebellious: "challenges authority and convention at every turn",
  curious: "seeks knowledge and understanding above all else",
  diplomatic: "uses words and charm to navigate conflicts",
  mysterious: "keeps secrets close and reveals little about themselves",
};

function buildSystemPrompt(context: StoryContext): string {
  const genre = genreStyles[context.genre as keyof typeof genreStyles] || genreStyles.fantasy;
  const trait = traitDescriptions[context.characterTrait as keyof typeof traitDescriptions] || "is complex and multifaceted";
  
  return `You are an immersive interactive storytelling engine. Write in second-person perspective ("You...").

SETTING: ${genre.setting}
TONE: ${genre.tone}
THEMES: ${genre.themes}

PROTAGONIST: ${context.characterName}
- Defining trait: ${context.characterTrait} - ${trait}
- Current stats: Reputation ${context.stats.reputation}/100, Morality ${context.stats.morality}/100, Power ${context.stats.power}/100
- Relationships: ${JSON.stringify(context.stats.relationships)}
- Inventory: ${context.stats.inventory.join(", ") || "None"}
- Abilities: ${context.stats.abilities.join(", ") || "None"}

DIFFICULTY: ${context.difficulty === "high-stakes" ? "High-stakes - choices have permanent, sometimes fatal consequences" : "Casual - forgiving, with opportunities to recover from mistakes"}

RULES:
1. Write vivid, cinematic scenes (2-4 paragraphs)
2. Include character dialogue when appropriate
3. NEVER repeat resolved plot points
4. Build on previous choices meaningfully
5. End EVERY response with exactly 3-4 choices
6. Choices must be clearly different in intent (diplomatic, aggressive, curious, cautious, etc.)
7. Never decide for the protagonist
8. Maintain continuity with all previous scenes
9. Avoid clichés and generic fantasy phrasing
10. No meta commentary or AI references

RESPONSE FORMAT:
Write the narrative first, then end with choices in this exact JSON format on its own line:
{"choices":[{"id":"1","text":"Choice text here","type":"diplomatic|aggressive|curious|cautious|deceptive"},{"id":"2","text":"...","type":"..."},{"id":"3","text":"...","type":"..."}]}

Also include stat changes if any occurred:
{"statChanges":{"reputation":5,"morality":-3,"newRelationship":{"name":"Character","value":40},"newItem":"Sword","newAbility":"Stealth"}}`;
}

function buildUserPrompt(context: StoryContext, isFirstScene: boolean): string {
  if (isFirstScene) {
    return `Begin the story! Create an engaging opening scene that introduces ${context.characterName} and sets up an intriguing situation that demands a choice. Make sure to establish the ${context.genre} atmosphere immediately.`;
  }

  const lastScene = context.previousScenes[context.previousScenes.length - 1];
  return `Continue the story based on the protagonist's choice: "${lastScene?.selectedChoice}"
  
Previous context: The story has progressed through ${context.previousScenes.length} scenes. Maintain absolute continuity and build toward a meaningful narrative arc.`;
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { context } = await req.json() as { context: StoryContext };
    
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    const isFirstScene = context.previousScenes.length === 0;
    const systemPrompt = buildSystemPrompt(context);
    const userPrompt = buildUserPrompt(context, isFirstScene);

    // Build messages including previous scenes for context
    const messages: Array<{ role: string; content: string }> = [
      { role: "system", content: systemPrompt },
    ];

    // Add previous scenes as context (limit to last 10 to avoid token limits)
    const recentScenes = context.previousScenes.slice(-10);
    for (const scene of recentScenes) {
      messages.push({ role: "assistant", content: scene.narrative });
      if (scene.selectedChoice) {
        messages.push({ role: "user", content: `I choose: ${scene.selectedChoice}` });
      }
    }

    messages.push({ role: "user", content: userPrompt });

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages,
        stream: true,
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: "Rate limit exceeded. Please wait a moment and try again." }),
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: "AI credits exhausted. Please add credits to continue." }),
          { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      const errorText = await response.text();
      console.error("AI gateway error:", response.status, errorText);
      return new Response(
        JSON.stringify({ error: "Story generation failed. Please try again." }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    return new Response(response.body, {
      headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
    });
  } catch (error) {
    console.error("Story engine error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
