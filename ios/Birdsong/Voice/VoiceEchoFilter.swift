import Accelerate

/// Compare the 16 kHz mic signal with what the phone actually rendered. This also runs
/// when the call had to start without Apple's voice processing.
struct VoiceEchoFilter {
    // Allow for device latency, room reflections and the taps delivering out of order.
    private let window = 320 // 20 ms at 16 kHz
    private var playback = [Float](repeating: 0, count: 8_000) // 500 ms

    mutating func rendered(_ samples: [Float]) {
        let recent = samples.suffix(playback.count)
        playback.removeFirst(recent.count)
        playback.append(contentsOf: recent)
    }

    func clean(_ mic: [Float]) -> [Float] {
        guard mic.count >= window, mic.count < playback.count,
              vDSP.maximumMagnitude(playback) > 0.0001,
              let offset = match(mic) else { return mic }

        // Subtract scaled, delayed copies of the speaker signal. Search 7 ms later
        // and 2 ms earlier than the strongest arrival to catch nearby reflections.
        let first = max(offset - 112, 0)
        let last = min(offset + 32, playback.count - mic.count)
        let reference = Array(playback[first..<(last + mic.count)])
        var residual = mic
        let originalPower = vDSP.sumOfSquares(mic)
        var dots = [Float](repeating: 0, count: last - first + 1)
        for _ in 0..<24 {
            vDSP_conv(reference, 1, residual, 1, &dots, 1, vDSP_Length(dots.count), vDSP_Length(mic.count))
            let index = Int(vDSP.indexOfMaximumMagnitude(dots).0)
            let echo = reference[index..<(index + mic.count)]
            let power = vDSP.sumOfSquares(echo)
            guard power > 0, dots[index] * dots[index] > 0.0001 * originalPower * power else { break }
            residual = vDSP.add(multiplication: (echo, -dots[index] / power), residual)
        }

        // Reject chance correlations with the caller's voice. If playback explains
        // most of the energy, suppress its quieter reflections between syllables too.
        let remaining = vDSP.sumOfSquares(residual)
        guard remaining <= 0.75 * originalPower else { return mic }
        let mostlyEcho = remaining < 0.42 * originalPower
        let floor = mostlyEcho ? 0.125 * originalPower / Float(mic.count) : 0
        // An interruption can start halfway through a buffer.
        for start in stride(from: 0, to: mic.count, by: window) {
            let range = start..<min(start + window, mic.count)
            let threshold = (mostlyEcho ? 0.45 : 0.25) * vDSP.sumOfSquares(mic[range])
            if vDSP.sumOfSquares(residual[range]) < threshold + floor * Float(range.count) {
                vDSP.clear(&residual[range])
            }
        }
        return residual
    }

    /// Find the playback delay by normalized cross-correlation. Emphasize changes
    /// between samples so two voices sharing a low note don't count as a match.
    private func match(_ mic: [Float]) -> Int? {
        let input = vDSP.subtract(mic.dropFirst(), mic.dropLast())
        let reference = vDSP.subtract(playback.dropFirst(), playback.dropLast())
        let count = reference.count - input.count + 1
        let energy = vDSP.sumOfSquares(input)
        guard energy > 0 else { return nil }
        var dots = [Float](repeating: 0, count: count)
        var power = dots
        vDSP_conv(reference, 1, input, 1, &dots, 1, vDSP_Length(count), vDSP_Length(input.count))
        vDSP_vswsum(vDSP.square(reference), 1, &power, 1, vDSP_Length(count), vDSP_Length(input.count))
        let scores = vDSP.divide(vDSP.square(dots), vDSP.threshold(power, to: 0.00001, with: .clampToThreshold))
        let (index, score) = vDSP.indexOfMaximum(scores)
        // Short buffers are more likely to match by chance.
        let correlation: Float = mic.count < 1_000 ? 0.4 : 0.3
        return score > correlation * correlation * energy ? Int(index) : nil
    }
}
