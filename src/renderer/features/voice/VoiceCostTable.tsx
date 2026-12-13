import "./voiceCostTable.css";

/** Rough Inworld Realtime costs on the Creator plan, so users can gauge voice spend. */
export function VoiceCostTable() {
  return (
    <div className="settings-field">
      <h3 className="settings-section">Approximate costs</h3>
      <table className="voice-cost-table">
        <thead>
          <tr>
            <th />
            <th>1 minute</th>
            <th>1 hour</th>
            <th>1 day</th>
            <th>Detail</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">Idle</th>
            <td>0.17¢</td>
            <td>$0.10</td>
            <td>$2.40</td>
            <td>STT while the mic streams. Muting or ending the call stops billing.</td>
          </tr>
          <tr>
            <th scope="row">Agent speaking</th>
            <td>~2.40¢</td>
            <td>~$1.44</td>
            <td>~$34.56</td>
            <td>TTS for replies, plus STT and LLM usage.</td>
          </tr>
        </tbody>
      </table>
      <div className="settings-note">
        Costs use Inworld&apos;s Creator plan ($25/mo). On-Demand is about twice as much and higher tiers cost
        less. Voice web searches bill extra.
      </div>
    </div>
  );
}
