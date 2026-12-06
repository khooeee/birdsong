package com.khooeee.birdsong.sessions

import androidx.compose.foundation.background
import androidx.compose.foundation.combinedClickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Home
import androidx.compose.material.icons.filled.Warning
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.khooeee.birdsong.R
import com.khooeee.birdsong.model.Session
import com.khooeee.birdsong.ui.BirdsongIcons
import com.khooeee.birdsong.ui.theme.Spacing
import java.text.DateFormat
import java.util.Date

/**
 * A rail row with the title, working folder, agent, and status.
 * Long-press for the menu.
 * The open session is inked in: a rounded, inverted block that reads at a glance without color.
 */
@Composable
fun SessionRow(
    session: Session,
    pinned: Boolean,
    selected: Boolean,
    voice: Boolean,
    model: MainViewModel,
    onRename: (Session) -> Unit,
    onSnooze: (Session) -> Unit,
) {
    var menuOpen by remember { mutableStateOf(false) }
    val colors = MaterialTheme.colorScheme
    val ink = if (selected) colors.surface else colors.onSurface
    val muted = if (selected) colors.surface.copy(alpha = 0.78f) else colors.onSurfaceVariant
    Box {
        Row(
            Modifier
                .fillMaxWidth()
                .padding(horizontal = Spacing.s, vertical = 2.dp)
                .clip(MaterialTheme.shapes.small)
                .background(if (selected) colors.onSurface else colors.surface)
                .combinedClickable(onClick = { model.select(session.id) }, onLongClick = { menuOpen = true })
                .padding(horizontal = Spacing.m, vertical = Spacing.m)
                .semantics {
                    if (session.interrupted == true && !session.isWorking) stateDescription = "Interrupted"
                    else if (session.isUnread) stateDescription = "Unread"
                },
            verticalAlignment = Alignment.CenterVertically,
        ) {
            CompositionLocalProvider(LocalContentColor provides ink) {
                if (session.isHome) {
                    Icon(Icons.Filled.Home, contentDescription = "Home", tint = muted)
                    Spacer(Modifier.width(Spacing.m))
                }
                Column(Modifier.weight(1f)) {
                    Text(
                        session.title,
                        style = MaterialTheme.typography.bodyLarge,
                        fontWeight = if (session.isUnread) FontWeight.SemiBold else FontWeight.Normal,
                        maxLines = 3,
                        overflow = TextOverflow.Ellipsis,
                    )
                    val folder = session.cwd.split('/').lastOrNull { it.isNotEmpty() } ?: session.cwd
                    val folderAndAgent = if (folder.isEmpty()) session.agent else "$folder (${session.agent})"
                    Text(
                        folderAndAgent,
                        style = MaterialTheme.typography.bodyMedium,
                        color = muted,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                    )
                    val notice = continuationNotice(session)
                    val detail = notice ?: session.error?.takeIf { session.status == Session.Status.Error }
                    detail?.let {
                        Text(
                            it,
                            style = MaterialTheme.typography.bodyMedium,
                            color = muted,
                            maxLines = if (notice != null) Int.MAX_VALUE else 2,
                            overflow = TextOverflow.Ellipsis,
                        )
                    }
                }
                Spacer(Modifier.width(Spacing.m))
                Row(horizontalArrangement = Arrangement.spacedBy(Spacing.s), verticalAlignment = Alignment.CenterVertically) {
                    if (voice) Icon(BirdsongIcons.Mic, contentDescription = "Voice on", modifier = Modifier.size(18.dp))
                    SnoozeBadge(session, muted)
                    StatusMark(session)
                }
            }
        }
        SessionMenu(session, pinned, expanded = menuOpen, onDismiss = { menuOpen = false }, model, onRename, onSnooze)
    }
}

/** Spinner while the agent works, then a square for a quit stop, a warning, or the unread dot. */
@Composable
private fun StatusMark(session: Session) {
    val ink = LocalContentColor.current
    when {
        session.isWorking -> CircularProgressIndicator(Modifier.size(18.dp), color = ink, strokeWidth = 2.dp)
        session.interrupted == true -> Box(
            Modifier.size(9.dp).background(ink, RoundedCornerShape(2.dp)).semantics { contentDescription = "Stopped" },
        )
        session.status == Session.Status.Error -> Icon(Icons.Filled.Warning, contentDescription = "Error")
        session.isUnread -> Box(Modifier.size(12.dp).background(ink, CircleShape))
    }
}

@Composable
private fun SnoozeBadge(session: Session, tint: Color) {
    val pr = session.snoozedPullRequest?.url?.let(GitHubPullRequest::parse)
    if (pr != null) {
        val reason = if (session.snoozedPullRequest?.waitsForApproval == true) "approval" else "checks"
        Icon(
            BirdsongIcons.PullRequest,
            contentDescription = "Waiting for $reason on ${pr.label}",
            modifier = Modifier.size(18.dp),
            tint = tint,
        )
    } else {
        session.snoozedUntil?.let { until ->
            val time = DateFormat.getDateTimeInstance(DateFormat.MEDIUM, DateFormat.SHORT).format(Date(until.toLong()))
            Icon(
                painterResource(R.drawable.ic_session_snoozed),
                contentDescription = "Snoozed until $time",
                modifier = Modifier.size(18.dp),
                tint = tint,
            )
        }
    }
}
