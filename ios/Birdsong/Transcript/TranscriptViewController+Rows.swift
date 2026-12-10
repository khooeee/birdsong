import UIKit

// Transcript row updates and interactions.
extension TranscriptViewController {
    func apply(changed: [String]) {
        var snapshot = NSDiffableDataSourceSnapshot<Int, Row>()
        snapshot.appendSections([0])
        let rows = Row.rows(for: turns)
        snapshot.appendItems(rows)
        let previous = dataSource.snapshot()
        var changedIds = Set(changed)
        let buildableTurnId = planning.buildableTurnId(session: session, turns: turns)
        if buildableTurnId != displayedBuildableTurnId {
            changedIds.formUnion([buildableTurnId, displayedBuildableTurnId].compactMap { $0 })
            displayedBuildableTurnId = buildableTurnId
        }
        let stale = rows.filter { changedIds.contains($0.turnId) && previous.indexOfItem($0) != nil }
        if !stale.isEmpty { snapshot.reconfigureItems(stale) }
        dataSource.apply(snapshot, animatingDifferences: false) { [weak self] in
            self?.updateScrollPosition()
        }
        updateComposer()
        setNeedsUpdateContentUnavailableConfiguration()
    }

    /// Queue a follow-up unless this agent steers and the running turn has a prompt to steer into.
    func updateComposer() {
        composer.isRunning = turns.contains { $0.status == .running && $0.queued != true }
        let agentTurn = turns.last { $0.status == .running && $0.queued != true && $0.nonAgent != true }
        composer.canSteer = session.supportsSteering == true && agentTurn?.agentStarted != true
    }

    func makeDataSource() -> UICollectionViewDiffableDataSource<Int, Row> {
        let prompt = UICollectionView.CellRegistration<TranscriptPromptCell, Row> { [weak self] cell, _, row in
            guard let turn = self?.turn(row.turnId) else { return }
            TurnCellConfigurator.configure(cell, turn: turn, kind: row.kind)
            cell.onDetails = { [weak self] in self?.showDetails(row.turnId, openAtEnd: false) }
        }
        let reply = UICollectionView.CellRegistration<TranscriptReplyCell, Row> { [weak self] cell, _, row in
            guard let turn = self?.turn(row.turnId), let self else { return }
            cell.configure(with: turn, client: self.client, canBuild: row.turnId == self.displayedBuildableTurnId)
            cell.onBuild = { [weak self] in self?.buildPlan(turn) }
            cell.onDetails = { [weak self] in self?.showDetails(row.turnId, openAtEnd: true) }
            cell.onOpenImage = { [weak self] name, siblings in self?.presentImage(name, siblings: siblings) }
        }
        let handoff = UICollectionView.CellRegistration<TranscriptHandoffCell, Row> { [weak self] cell, _, row in
            guard let turn = self?.turn(row.turnId) else { return }
            cell.configure(text: turn.user)
            cell.onDetails = { [weak self] in self?.showDetails(row.turnId, openAtEnd: true) }
        }
        return UICollectionViewDiffableDataSource(collectionView: collectionView) { collectionView, indexPath, row in
            switch row.kind {
            case .reply: collectionView.dequeueConfiguredReusableCell(using: reply, for: indexPath, item: row)
            case .handoff: collectionView.dequeueConfiguredReusableCell(using: handoff, for: indexPath, item: row)
            case .prompt, .steer: collectionView.dequeueConfiguredReusableCell(using: prompt, for: indexPath, item: row)
            }
        }
    }

    /// A sheet, so this screen's streams stay open underneath and keep the session read.
    func showDetails(_ turnId: String, openAtEnd: Bool) {
        let details = TurnDetailsViewController(
            client: client, sessionId: session.id, turnId: turnId, snoozeMenu: snoozeMenu, openAtEnd: openAtEnd
        )
        present(UINavigationController(rootViewController: details), animated: true)
    }

    private func buildPlan(_ turn: RemoteTurn) {
        guard turn.id == planning.buildableTurnId(session: session, turns: turns), let plan = turn.plan else { return }
        scrollPosition.followEnd()
        planning.build(plan)
    }

    private func presentImage(_ name: String, siblings: [String]) {
        ImageViewerPresenter.present(names: siblings, startIndex: siblings.firstIndex(of: name) ?? 0, client: client, from: self)
    }
}

extension TranscriptViewController: UICollectionViewDelegate {
    func scrollViewDidScroll(_ scrollView: UIScrollView) {
        guard scrollView.isTracking || scrollView.isDecelerating else { return }
        scrollPosition.didScroll(collectionView)
    }

    func collectionView(
        _ collectionView: UICollectionView,
        contextMenuConfigurationForItemsAt indexPaths: [IndexPath],
        point: CGPoint
    ) -> UIContextMenuConfiguration? {
        guard let row = indexPaths.first.flatMap(dataSource.itemIdentifier(for:)),
              let turn = turn(row.turnId)
        else { return nil }
        let details = UIAction(title: "Turn Details", image: UIImage(systemName: "info.circle")) { [weak self] _ in
            self?.showDetails(row.turnId, openAtEnd: row.opensDetailsAtEnd)
        }
        let copy = TurnCellConfigurator.copyText(turn, kind: row.kind).map { text in
            UIAction(title: "Copy", image: UIImage(systemName: "doc.on.doc")) { _ in UIPasteboard.general.string = text }
        }
        let bookmark = bookmarks.action(turn: turn, kind: row.kind)
        return UIContextMenuConfiguration(actionProvider: { _ in
            UIMenu(children: [bookmark, copy, details].compactMap { $0 })
        })
    }
}
