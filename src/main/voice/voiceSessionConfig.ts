import type { AppSettings } from "../../shared/appSettings";
import type { Session } from "../../shared/session";
import { voiceInstructions } from "./voiceInstructions";
import { voiceToolDefs } from "./voiceToolDefs";
import { VOICE_TTS_MODEL } from "./voiceTtsModel";

/** Configure the agent over the sideband. The initial WebRTC offer already set up conversational TTS. */
export function voiceSessionConfig(settings: AppSettings, session: Session, prompts: string[]) {
  return {
    type: "session.update",
    session: {
      type: "realtime",
      model: settings.voiceModel,
      ...(settings.voiceReasoning !== "DEFAULT" && {
        text_generation_config: { reasoning: { effort: settings.voiceReasoning } },
      }),
      instructions: voiceInstructions(settings, session),
      output_modalities: ["audio"],
      audio: {
        input: {
          // Server-side noise reduction before speech detection; far field because the user is usually across the room.
          noise_reduction: { type: "far_field" },
          transcription: { model: "inworld/inworld-stt-1", prompts },
          // Let Inworld find sentence boundaries. Birdsong checks overlapping speech before cutting off a reply.
          turn_detection: { type: "semantic_vad", eagerness: "low", create_response: false, interrupt_response: false },
        },
        // WebRTC carries replies on the media track, but acknowledgments arrive as separate PCM chunks.
        output: { model: VOICE_TTS_MODEL, voice: settings.voiceName, format: { type: "audio/pcm", rate: 24_000 } },
      },
      tools: voiceToolDefs,
      tool_choice: "auto",
      providerData: {
        // Word alignment makes Inworld stream the reply transcript as it is synthesized; without it the
        // transcript arrives in one delta after the audio, so the chat can't stream the reply's text.
        tts: { timestamp_type: "WORD" },
        // Check for a complete thought sooner, but keep low eagerness's confidence and noise thresholds.
        stt: { voice_profile: false, min_end_of_turn_silence: 220, max_turn_silence: 2_000 },
        memory: { enabled: true, turn_interval: 5, max_memory_length: 2000, max_facts: 10 },
        backchannel: {
          enabled: true,
          min_speech_ms: 5_000,
          require_pause: true,
          max_per_turn: 1,
          volume_gain: 0.5,
          decider_kind: "rule",
          rule_fire_probability: 0.3,
          allowed_phrases: ["Mm-hmm."],
        },
        responsiveness: {
          enabled: true,
          initial_wait_timeout_ms: 1_600,
          min_filler_gap_ms: 15_000,
          max_initial_per_turn: 1,
          prompt_template: `Give one brief, natural acknowledgment in ${settings.voiceLanguage} while the answer is pending. Vary the wording. No answer, promises or questions.`,
        },
      },
    },
  };
}
