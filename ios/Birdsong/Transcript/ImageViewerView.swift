import SwiftUI
import UIKit

/// Fullscreen viewer for saved transcript images: paging, pinch-to-zoom, pan, tap to reset. Like the desktop viewer.
struct ImageViewerView: View {
    let names: [String]
    let load: (String) async -> UIImage?
    @State private var index: Int
    @Environment(\.dismiss) private var dismiss

    init(names: [String], startIndex: Int, load: @escaping (String) async -> UIImage?) {
        self.names = names
        self.load = load
        _index = State(initialValue: min(max(startIndex, 0), max(names.count - 1, 0)))
    }

    var body: some View {
        ZStack {
            Color.black.ignoresSafeArea()
            TabView(selection: $index) {
                ForEach(Array(names.enumerated()), id: \.offset) { offset, name in
                    ImagePage(name: name, load: load).tag(offset)
                }
            }
            .tabViewStyle(.page(indexDisplayMode: .never))
            .ignoresSafeArea()

            VStack {
                HStack {
                    Spacer()
                    Button {
                        dismiss()
                    } label: {
                        Image(systemName: "xmark.circle.fill")
                            .font(.title2)
                            .symbolRenderingMode(.palette)
                            .foregroundStyle(.white, .black.opacity(0.5))
                            .padding(12)
                    }
                    .accessibilityLabel("Close")
                }
                Spacer()
                if names.count > 1 {
                    Text("\(index + 1) / \(names.count)")
                        .font(.footnote.monospacedDigit())
                        .foregroundStyle(.white)
                        .padding(.horizontal, 12)
                        .padding(.vertical, 6)
                        .background(.black.opacity(0.5), in: Capsule())
                        .padding(.bottom, 16)
                }
            }
        }
    }
}

/// One image, pinch-to-zoom and pan while zoomed; a double tap resets to fit.
private struct ImagePage: View {
    let name: String
    let load: (String) async -> UIImage?

    @State private var image: UIImage?
    @State private var missing = false
    @State private var scale: CGFloat = 1
    @State private var lastScale: CGFloat = 1
    @State private var offset: CGSize = .zero
    @State private var lastOffset: CGSize = .zero

    var body: some View {
        GeometryReader { proxy in
            ZStack {
                if let image {
                    Image(uiImage: image)
                        .resizable()
                        .scaledToFit()
                        .scaleEffect(scale)
                        .offset(offset)
                        .gesture(zoom)
                        .simultaneousGesture(pan)
                        .onTapGesture(count: 2) { resetZoom() }
                } else if missing {
                    Text("Image unavailable").foregroundStyle(.white)
                } else {
                    ProgressView().tint(.white)
                }
            }
            .frame(width: proxy.size.width, height: proxy.size.height)
        }
        .task(id: name) {
            let loaded = await load(name)
            image = loaded
            missing = loaded == nil
        }
    }

    private var zoom: some Gesture {
        MagnificationGesture()
            .onChanged { value in scale = max(1, lastScale * value) }
            .onEnded { value in
                lastScale = max(1, lastScale * value)
                scale = lastScale
                if lastScale == 1 { resetOffset() }
            }
    }

    private var pan: some Gesture {
        DragGesture()
            .onChanged { value in
                guard scale > 1 else { return }
                offset = CGSize(width: lastOffset.width + value.translation.width, height: lastOffset.height + value.translation.height)
            }
            .onEnded { _ in lastOffset = offset }
    }

    private func resetZoom() {
        scale = 1
        lastScale = 1
        resetOffset()
    }

    private func resetOffset() {
        offset = .zero
        lastOffset = .zero
    }
}
