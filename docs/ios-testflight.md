# External TestFlight for Birdsong

Testers need iOS or iPadOS 26 or later, TestFlight and an eligible Apple Account. There’s no device registration. A work phone must allow beta apps and local network access for pairing. Apple [excludes Managed Apple Accounts created in reserved domains](https://developer.apple.com/help/app-store-connect/test-a-beta-version/testflight-overview/).

## First upload

1. Sign in to the shipping team in Xcode. Install XcodeGen and set `DEVELOPMENT_TEAM` in `ios/Config/Local.xcconfig` as described in [iOS setup](../README.md#ios-app).
2. In [App Store Connect → Apps](https://appstoreconnect.apple.com/apps), create the iOS app if needed. Use the app’s bundle ID `com.khooeee.birdsong`, an available name, primary language and unique SKU. Xcode signs the embedded share extension with the same team. It has no separate store listing.
3. Check the [privacy policy](ios-privacy.md) against the services in use and confirm its public link opens before submission. Both targets declare use of their own settings and no non-exempt encryption. The client uses Apple’s networking, Keychain and CryptoKit APIs. Recheck [Apple’s encryption guidance](https://developer.apple.com/help/app-store-connect/reference/app-information/export-compliance-documentation-for-encryption/) if dependencies change.
4. From the repository root, upload the next unused build number. For example, for version 1.0 build 2, run the following command.

```sh
npm run ios:ipa -- --testflight 2 --upload
```

Omit `--upload` for a local export to `ios/build/testflight-2/`. This IPA is for App Store Connect. To install it on a phone, distribute the build through TestFlight. Use a higher number for each subsequent upload. Change `MARKETING_VERSION` in `ios/project.yml` when starting a new version.

## Invite testers

1. Under **TestFlight → Test Information**, add the [beta description, feedback email and review contact](https://developer.apple.com/help/app-store-connect/test-a-beta-version/provide-test-information/). Supply a monitored address and a contact Apple can reach. Use the text below as a starting point.
2. Create an internal group first if there isn’t one. Create an external group, add the processed build, enter **What to Test** and submit for review. Uploading alone doesn’t invite anyone.
3. Once approved, invite the tester by email or enable a public link. For one phone, use email. Apple [reviews the first build and can review later ones](https://developer.apple.com/help/app-store-connect/test-a-beta-version/invite-external-testers/). Replace each build before its [90-day expiry](https://developer.apple.com/help/app-store-connect/test-a-beta-version/testflight-overview/).
4. On the phone, accept the invitation in TestFlight, install Birdsong and tap **Try a Demo**. For live sessions on the same Wi-Fi, follow [Local network](../README.md#local-network). Tailscale is optional. Push alerts require a production APNs key from the signing team on the paired Mac. Keep that key private.

## Text for App Store Connect

**Beta App Description**

Birdsong lets you manage coding agent sessions on your Mac from your iPhone or iPad. Follow replies, send prompts, review changes and edit files. Explore sample sessions offline or pair your Mac over the local network or Tailscale.

**Privacy Policy URL**

[https://github.com/khooeee/birdsong/blob/main/docs/ios-privacy.md](https://github.com/khooeee/birdsong/blob/main/docs/ios-privacy.md)

**What to Test**

Tap Try a Demo and open Plan the field guide. Send `summary`, bookmark a reply, edit README.md in Files and check Diff. Return to the list and tap Exit Demo. If you have Birdsong on your Mac, try local pairing, send a prompt and check that the reply appears on both screens. Report connection problems with your OS version. Keep QR codes and pairing links private.

**Review Notes**

Birdsong has no account sign-in. Choose Try a Demo on the Privacy & AI screen or the initial pairing screen. It uses local sample data. You can create, pin and filter sessions, send simulated prompts, inspect turn details, bookmark messages and edit a sample file. Exit Demo resets the samples.

Live sessions require Birdsong on the tester’s own Mac. In Settings → Mobile on that Mac, enable local network access, choose Show QR Code and scan it with the iPhone Camera. Allow sharing in Birdsong, tap Connect and grant Local Network access. The Mac also supports an optional private Tailscale connection. The app exchanges session data and file edits with Birdsong on the Mac. Agents and shell commands execute there.

Voice, attachments, sharing from other apps, alerts and live agent tools require a paired Mac. Voice uses Inworld through the Mac. A user starts the call from a session. CallKit and background audio let the user mute or end the call and continue talking while the screen is locked.

## Review access

Never submit a personal pairing link. It grants control of the paired Mac. The demo covers the main session workflow. For full access, provide [desktop setup instructions](../README.md) and arrange an isolated test environment if requested. If relying on a demo in place of credentials, check [App Review Guideline 2.1](https://developer.apple.com/app-store/review/guidelines/#app-completeness) about prior approval.
