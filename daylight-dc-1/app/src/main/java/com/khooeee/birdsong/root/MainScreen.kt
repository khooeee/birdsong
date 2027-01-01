package com.khooeee.birdsong.root

import android.Manifest
import android.content.Context
import android.content.pm.PackageManager
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.width
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.VerticalDivider
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.LifecycleStartEffect
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import com.khooeee.birdsong.agenthealth.AgentHealthDialog
import com.khooeee.birdsong.app.BirdsongApplication
import com.khooeee.birdsong.app.LaunchRequests
import com.khooeee.birdsong.find.FindInHistoryPage
import com.khooeee.birdsong.model.Session
import com.khooeee.birdsong.model.SnoozeType
import com.khooeee.birdsong.network.BirdsongClient
import com.khooeee.birdsong.notify.TurnNotifications
import com.khooeee.birdsong.sessions.GitHubSnoozeLink
import com.khooeee.birdsong.sessions.LocalGitHubHosts
import com.khooeee.birdsong.sessions.LocalLinkSnooze
import com.khooeee.birdsong.sessions.LocalSnoozeTypes
import com.khooeee.birdsong.sessions.MainViewModel
import com.khooeee.birdsong.sessions.NewSessionPage
import com.khooeee.birdsong.sessions.RailExpandNotch
import com.khooeee.birdsong.sessions.RenameDialog
import com.khooeee.birdsong.sessions.RunWorkflowDialog
import com.khooeee.birdsong.sessions.SessionFilter
import com.khooeee.birdsong.sessions.SessionListPane
import com.khooeee.birdsong.sessions.SessionTagsDialog
import com.khooeee.birdsong.sessions.SnoozeSessionDialog
import com.khooeee.birdsong.sessions.StopHomeDialog
import com.khooeee.birdsong.sessions.moveActiveToRecent
import com.khooeee.birdsong.sessions.tagsInUse
import com.khooeee.birdsong.systemload.SystemLoadDialog
import com.khooeee.birdsong.ui.rememberTextScale
import com.khooeee.birdsong.ui.theme.Spacing
import com.khooeee.birdsong.usage.UsageDialog
import kotlinx.coroutines.launch

/** Two panes in either orientation: the rail on the left, the open session's transcript on the right. */
@Composable
fun MainScreen(
    client: BirdsongClient,
    connectionName: String,
    app: BirdsongApplication,
    requests: LaunchRequests,
    keyDispatcher: WindowKeyDispatcher,
    shortcutsEnabled: Boolean,
    onPair: () -> Unit,
) {
    val model = viewModel(key = client.config.link) {
        val draftCache = app.getSharedPreferences("composer-drafts", Context.MODE_PRIVATE)
        MainViewModel(client, TurnNotifications(app), app.voice, draftCache)
    }
    LifecycleStartEffect(model) {
        model.start()
        onStopOrDispose { model.stop() }
    }
    val list by model.list.collectAsStateWithLifecycle()
    val connection by model.connection.collectAsStateWithLifecycle()
    val selectedId by model.selectedId.collectAsStateWithLifecycle()
    val railMode by model.railMode.collectAsStateWithLifecycle()
    val keybindings by model.keybindings.collectAsStateWithLifecycle()
    val snoozeTypes by model.snoozeTypes.collectAsStateWithLifecycle()
    val systemLoad by model.systemLoad.collectAsStateWithLifecycle()
    val gitHubHosts by model.gitHubHosts.collectAsStateWithLifecycle()
    val tappedSession by requests.sessionId.collectAsState()
    var filter by rememberSaveable(stateSaver = SessionFilter.Saver) { mutableStateOf(SessionFilter()) }
    var railCollapsed by rememberSaveable { mutableStateOf(false) }
    var railHeaderHeight by remember { mutableStateOf(0.dp) }
    var creating by remember { mutableStateOf(false) }
    var findingHistory by remember { mutableStateOf(false) }
    var showingUsage by remember { mutableStateOf(false) }
    var showingAgentHealth by remember { mutableStateOf(false) }
    var showingSystemLoad by remember { mutableStateOf(false) }
    var renaming by remember { mutableStateOf<Session?>(null) }
    var tagging by remember { mutableStateOf<Session?>(null) }
    var runningWorkflow by remember { mutableStateOf<Session?>(null) }
    var snoozing by remember { mutableStateOf<Session?>(null) }
    // A session just created: its composer takes focus once the rail lists it.
    var focusPromptSessionId by remember { mutableStateOf<String?>(null) }
    val alert by model.alert.collectAsStateWithLifecycle()
    val confirmStopHome by model.actions.confirmStopHome.collectAsStateWithLifecycle()
    val promptFocus = remember { FocusRequester() }
    val searchFocus = remember { FocusRequester() }
    val scope = rememberCoroutineScope()
    val textScale = rememberTextScale()

    LaunchedEffect(tappedSession) {
        tappedSession?.let(model::select)
        requests.sessionId.value = null
    }
    // Opening another session first drops the pending focus, so it never lands late.
    LaunchedEffect(selectedId) {
        if (focusPromptSessionId != null && focusPromptSessionId != selectedId) focusPromptSessionId = null
    }
    val shortcutAction: (MainShortcut) -> Unit = { shortcut ->
        when (shortcut) {
            MainShortcut.FocusPrompt -> if (railMode == RailMode.Sessions && model.activeSession() != null) promptFocus.requestFocus()
            MainShortcut.FocusSearch -> searchFocus.requestFocus()
            // Starting a session needs the Mac; ignore the shortcut while it can't be reached.
            MainShortcut.NewSession -> if (!connection.unreachable) creating = true
            MainShortcut.ForkSession -> model.forkActive()
            MainShortcut.ToggleHome -> model.toggleHome()
            MainShortcut.RenameSession -> {
                renaming = model.activeSession()?.takeUnless { it.isHome }
            }
            MainShortcut.TogglePin -> model.togglePinActive()
            MainShortcut.MoveToRecent -> if (railMode == RailMode.Sessions) model.moveActiveToRecent(filter)
            MainShortcut.NextSession -> model.stepSession(1, filter)
            MainShortcut.PreviousSession -> model.stepSession(-1, filter)
            MainShortcut.PageUp -> scope.launch { model.transcriptScrollPositions.page(towardOlder = true) }
            MainShortcut.PageDown -> scope.launch { model.transcriptScrollPositions.page(towardOlder = false) }
            MainShortcut.JumpToBottom -> model.transcriptScrollPositions.jumpToBottom()
            MainShortcut.ToggleUnread -> model.toggleUnreadActive()
            MainShortcut.StopAgent -> model.stopActive()
            MainShortcut.ShowSessions -> if (model.activeSession() != null) model.setRailMode(RailMode.Sessions)
            MainShortcut.ShowFiles -> if (model.activeSession() != null) model.setRailMode(RailMode.Files)
            MainShortcut.ShowDiff -> if (model.activeSession() != null) model.setRailMode(RailMode.Diff)
            MainShortcut.ToggleHomeFiles -> model.toggleHomeFiles()
            MainShortcut.SaveFile -> model.saveActiveFile()
            MainShortcut.ShowFolders -> model.showActiveFolders()
            MainShortcut.ZoomIn -> textScale.onIncrement()
            MainShortcut.ZoomOut -> textScale.onDecrement()
            MainShortcut.ResetZoom -> textScale.onReset()
        }
    }
    val currentShortcutAction by rememberUpdatedState(shortcutAction)
    val currentKeybindings by rememberUpdatedState(keybindings)
    val currentMode by rememberUpdatedState(railMode)
    val currentShortcutsEnabled by rememberUpdatedState(
        shortcutsEnabled && !creating && !findingHistory && !showingUsage && !showingAgentHealth && !showingSystemLoad &&
            renaming == null && tagging == null && runningWorkflow == null && snoozing == null && alert == null &&
            !confirmStopHome,
    )
    DisposableEffect(keyDispatcher) {
        val handler: (android.view.KeyEvent) -> Boolean = { event ->
            MainShortcut.dispatch(
                event = event,
                enabled = currentShortcutsEnabled,
                bindings = currentKeybindings,
                mode = currentMode,
                allowStopAgent = model.activeSession()?.status == Session.Status.Running,
                escapeShowsFolders = model.showsActiveFile(),
            ) { currentShortcutAction(it) }
        }
        keyDispatcher.handler = handler
        onDispose { if (keyDispatcher.handler === handler) keyDispatcher.handler = null }
    }

    AskForAlerts(app)

    BoxWithConstraints(Modifier.fillMaxSize().railSwipe(railCollapsed) { railCollapsed = it }) {
        // About 325dp of a portrait DC-1's ~900dp, and 400dp of landscape's ~1200dp.
        val railWidth = (maxWidth * 0.36f).coerceIn(300.dp, 400.dp)
        Row(Modifier.fillMaxSize()) {
            if (!railCollapsed) {
                SessionListPane(
                    model = model,
                    connectionName = connectionName,
                    onPair = onPair,
                    filter = filter,
                    onFilterChange = { filter = it },
                    searchFocus = searchFocus,
                    onNewSession = { creating = true },
                    onFindHistory = { findingHistory = true },
                    onShowUsage = { showingUsage = true },
                    onShowAgentHealth = { showingAgentHealth = true },
                    onShowSystemLoad = { showingSystemLoad = true },
                    onRename = { renaming = it },
                    onTags = { tagging = it },
                    onRunWorkflow = { runningWorkflow = it },
                    onSnooze = { snoozing = it },
                    mode = railMode,
                    onMode = model::setRailMode,
                    onCollapse = { railCollapsed = true },
                    onHeaderHeight = { railHeaderHeight = it },
                    modifier = Modifier.width(railWidth).fillMaxHeight(),
                )
                // The one full-height rule: an ink line that splits rail from transcript on a screen with no color.
                VerticalDivider(thickness = Spacing.ink, color = MaterialTheme.colorScheme.onSurface)
            }
            val snoozeOnLink: (GitHubSnoozeLink, SnoozeType) -> Unit = { link, type ->
                model.activeSession()?.let { model.actions.snoozeOnLink(it, link, type) }
            }
            CompositionLocalProvider(
                LocalLinkSnooze provides snoozeOnLink,
                LocalSnoozeTypes provides snoozeTypes,
                LocalGitHubHosts provides gitHubHosts,
            ) {
                DetailPane(
                    model,
                    promptFocus,
                    Modifier.weight(1f).fillMaxHeight(),
                    focusPromptSessionId,
                    headerHeight = if (railCollapsed) 0.dp else railHeaderHeight,
                ) { focusPromptSessionId = null }
            }
        }
        // Floats over the detail pane's left edge, so collapsing gives the transcript the full width.
        if (railCollapsed) RailExpandNotch(onExpand = { railCollapsed = false })
    }

    if (creating) {
        NewSessionPage(
            client = model.client,
            recent = list?.let { it.unpinned + it.pinned }.orEmpty(),
            onCreated = {
                model.select(it.id)
                model.setRailMode(RailMode.Sessions)
                focusPromptSessionId = it.id
            },
            onDismiss = { creating = false },
        )
    }
    if (findingHistory) {
        FindInHistoryPage(
            client = model.client,
            initialQuery = filter.query,
            onSelect = { hit ->
                findingHistory = false
                filter = filter.copy(query = "")
                model.openHistoryHit(hit)
            },
            onDismiss = { findingHistory = false },
        )
    }
    if (showingUsage) UsageDialog(model.client, onDismiss = { showingUsage = false })
    if (showingAgentHealth) AgentHealthDialog(model.client, onDismiss = { showingAgentHealth = false })
    systemLoad?.takeIf { showingSystemLoad }?.let { load ->
        SystemLoadDialog(
            load,
            onOpen = {
                showingSystemLoad = false
                model.select(it)
                model.setRailMode(RailMode.Sessions)
            },
            onDismiss = { showingSystemLoad = false },
        )
    }
    renaming?.let { session -> RenameDialog(model.client, session, onDismiss = { renaming = null }) }
    tagging?.let { session ->
        SessionTagsDialog(model.client, session, list?.all.orEmpty().tagsInUse(), onDismiss = { tagging = null })
    }
    runningWorkflow?.let { session -> RunWorkflowDialog(model.client, session, onDismiss = { runningWorkflow = null }) }
    snoozing?.let { session ->
        SnoozeSessionDialog(
            model.client,
            session,
            sessions = list?.let { it.pinned + it.unpinned }.orEmpty(),
            types = snoozeTypes,
            onDismiss = { snoozing = null },
        )
    }
    if (confirmStopHome) {
        StopHomeDialog(onConfirm = { model.actions.startFreshHome(stop = true) }, onDismiss = model.actions::keepHome)
    }
    alert?.let {
        AlertDialog(
            onDismissRequest = model::dismissAlert,
            confirmButton = { TextButton(onClick = model::dismissAlert) { Text("OK") } },
            title = { Text(it.title) },
            text = { Text(it.message) },
        )
    }
}

/** Asks once for notifications, when this build can receive alerts at all. */
@Composable
private fun AskForAlerts(app: BirdsongApplication) {
    val context = LocalContext.current
    val launcher = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) {}
    LaunchedEffect(Unit) {
        val permission = Manifest.permission.POST_NOTIFICATIONS
        if (app.push.isAvailable && context.checkSelfPermission(permission) != PackageManager.PERMISSION_GRANTED) {
            launcher.launch(permission)
        }
    }
}
