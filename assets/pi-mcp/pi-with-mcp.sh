#!/bin/sh
# pi-acp runs this in place of `pi` (PI_ACP_PI_COMMAND) so Pi loads Birdsong's extensions: one registers the
# session's ACP mcpServers, which pi-acp accepts but never passes on, and one writes the session's title.
extensions=$(dirname "$0")
exec "${BIRDSONG_PI_COMMAND:-pi}" -e "$extensions/register-mcp-servers.js" -e "$extensions/write-session-title.js" "$@"
