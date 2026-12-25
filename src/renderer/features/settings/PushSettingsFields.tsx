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
        <div className="settings-field">
          <SecretKeyPicker
            name="APNs Key"
            busy={busy}
            load={window.birdsong.getApnsKeyInfo}
            pick={window.birdsong.pickApnsKey}
            remove={window.birdsong.removeApnsKey}
          />
          <div className="settings-note">Use the .p8 from the Apple developer portal.</div>
        </div>
      </div>
      <div className="settings-card-part" role="group" aria-label="Android">
        <h4>Android</h4>
        <div className="settings-field">
          <SecretKeyPicker
            name="FCM Service Account"
            busy={busy}
            load={window.birdsong.getFcmKeyInfo}
            pick={window.birdsong.pickFcmKey}
            remove={window.birdsong.removeFcmKey}
          />
          <div className="settings-note">
            In the Firebase console, open Project settings → Service accounts → Generate new private key.
          </div>
        </div>
      </div>
    </SettingsCard>
  );
}
