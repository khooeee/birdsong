import { SecretKeyPicker } from "./SecretKeyPicker";
import { SettingsCard } from "./SettingsCard";
import type { SettingsFieldsProps } from "./SettingsFieldsProps";

/** Turn alerts for the mobile apps: the APNs key for the iPhone and the Firebase key for Android. */
export function PushSettingsFields({ draft, busy, onChange }: SettingsFieldsProps) {
  return (
    <SettingsCard title="Push notifications">
      <div className="settings-note">
        Alerts a phone or tablet when a turn finishes and its app is in the background.
      </div>
      <div className="settings-card-part" role="group" aria-label="iPhone">
        <h4>iPhone</h4>
        <label>
          APNs key ID
          <input
            type="text"
            value={draft.apnsKeyId}
            disabled={busy}
            spellCheck={false}
            onChange={(e) => onChange({ apnsKeyId: e.target.value })}
          />
        </label>
        <label>
          APNs team ID
          <input
            type="text"
            value={draft.apnsTeamId}
            disabled={busy}
            spellCheck={false}
            onChange={(e) => onChange({ apnsTeamId: e.target.value })}
          />
        </label>
        <SecretKeyPicker
          name="APNs key"
          hint="Use the APNs key (.p8) from the Apple developer portal."
          removeWarning="iPhone alerts stop until you choose a key again. Apple lets you download a .p8 only once, so check you still have the file."
          busy={busy}
          load={window.birdsong.getApnsKeyInfo}
          pick={window.birdsong.pickApnsKey}
          remove={window.birdsong.removeApnsKey}
        />
      </div>
      <div className="settings-card-part" role="group" aria-label="Android">
        <h4>Android</h4>
        <SecretKeyPicker
          name="FCM service account key"
          hint="Use the FCM service account key (.json): in the Firebase console, open Project settings → Service accounts → Generate new private key."
          removeWarning="Android alerts stop until you choose a key again."
          busy={busy}
          load={window.birdsong.getFcmKeyInfo}
          pick={window.birdsong.pickFcmKey}
          remove={window.birdsong.removeFcmKey}
        />
      </div>
    </SettingsCard>
  );
}
