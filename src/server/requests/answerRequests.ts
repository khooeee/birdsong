import type { Engine } from "../../main/engine/Engine";
import { currentPlatform } from "../../main/platform/currentPlatform";
import { apnsKeyStore } from "../../main/push/apnsKeyStore";
import { fcmKeyStore } from "../../main/push/fcmKeyStore";
import { saveVoiceKey } from "../../main/voice/saveVoiceKey";
import { voiceKeyStore } from "../../main/voice/voiceKeyStore";
import type { ServerRequests } from "./ServerRequests";

/** Answers the `birdsong-server` commands from the running engine. */
export function answerRequests({ sessions, control, voice }: Engine, stop: () => void): ServerRequests {
  const answers: ServerRequests = {
    async status() {
      const { remoteEnabled, controlPort, tailscaleServePort, lanEnabled, lanPort } = sessions.getSettings();
      const [remote, voiceKey, iphoneKey, androidKey] = await Promise.all([
        control.status(), voiceKeyStore.info(), apnsKeyStore.info(), fcmKeyStore.info(),
      ]);
      return {
        version: currentPlatform.get().version,
        pid: process.pid,
        access: { remoteEnabled, controlPort, tailscaleServePort, lanEnabled, lanPort },
        remote,
        keys: { voice: voiceKey.hasKey, iphone: iphoneKey.hasKey, android: androidKey.hasKey },
      };
    },

    async setAccess(patch) {
      await control.apply(await sessions.updateSettings(patch));
      return answers.status();
    },

    async newLink() {
      await control.rotateToken();
      return answers.status();
    },

    async setKey(change) {
      if (change.key === "voice") {
        await saveVoiceKey(voice, change.value ?? "");
        return answers.status();
      }
      const store = change.key === "iphone" ? apnsKeyStore : fcmKeyStore;
      if (change.path === null) {
        await store.remove();
        return answers.status();
      }
      if (change.key === "iphone") {
        const { apnsKeyId, apnsTeamId } = { ...sessions.getSettings(), ...change.ids };
        if (!apnsKeyId || !apnsTeamId) throw new Error("Add --key-id and --team-id from the Apple developer portal.");
        await apnsKeyStore.importFromPath(change.path);
        await sessions.updateSettings({ apnsKeyId, apnsTeamId });
      } else {
        await fcmKeyStore.importFromPath(change.path);
      }
      return answers.status();
    },

    async stop() {
      stop();
    },
  };
  return answers;
}
