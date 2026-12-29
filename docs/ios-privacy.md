# Birdsong for iPhone and iPad · Privacy policy

Birdsong connects your device to the computer you pair with it. The app has no Birdsong account, advertising or tracking SDK. The developer runs no server that receives your sessions.

**Try a Demo** uses sample sessions on your device. Messages, commands and edits in the demo stay in memory and disappear when you exit. No AI service or computer receives them.

## When you pair

- Your phone connects directly to Birdsong on your computer over HTTPS, on the local network or through your Tailscale network. The pairing link grants access to the computer’s sessions. Keep it private.
- The phone stores pairing links and your sharing permission in the device Keychain. The Birdsong share extension uses the same Keychain entries. Preferences, recent share destinations and pending drafts can also be stored on the device.
- Session drafts sync to the computer as you type. Messages, images, files you edit, voice and items you send through the share sheet go to that computer. Attaching an image can upload it before you send the prompt. The computer keeps session history and uploaded images. Agents can change files and run commands with the computer’s permissions.

## Other services

The computer’s configuration determines which services receive data. Ask its owner which agents, tools and services are enabled before you pair.

- AI providers such as OpenAI and Anthropic can receive your prompts, conversation history, attachments, project files and tool results to carry out requests. Tools and integrations can send data to other services. If enabled on the computer, OpenTelemetry can send agent activity and errors to a server its owner chooses.
- When you start voice, Inworld receives microphone audio for transcription and text for speech synthesis, including replies, questions and approval requests. The transcript goes to the agent. Voice can continue with the screen locked until you end the call.
- If you allow notifications, the computer can register your device token. When alerts are configured, Apple’s push service can receive this token, badges, session IDs, titles and previews of replies or other alerts. Previews can appear on the Lock Screen.
- Apple processes TestFlight usage, diagnostics and any feedback you submit. The developer can see beta reports and feedback. Check screenshots and logs for private information before sharing them.

These services have their own privacy policies and retention periods. Birdsong cannot delete copies they hold.

## Your choices

Choose **… → Connect to Desktop → Privacy & AI → Withdraw Permission** to disconnect and block new sharing from the app and share sheet until you allow it again. Saved pairings and drafts remain. Work already sent can continue on the computer. In iOS Settings you can also turn off notifications, microphone, camera or local network access.

On the computer, use **Settings → Mobile → Rotate Token** to invalidate previous pairing links, end voice calls and stop alerts to every paired device. Turn off mobile access there to stop incoming connections. Keychain entries can outlast an app installation, so rotate the token if you lose a device. Use **Settings → General → History** to limit stored sessions or [manage local history](https://github.com/khooeee/birdsong#readme) on the computer. Project files are separate from session history.

For privacy questions or requests about feedback you sent, use **Send Beta Feedback** in TestFlight or contact the [project author](https://github.com/khooeee/birdsong/blob/main/package.json) at the email listed under `author`. Please leave out pairing links, keys and private work.
