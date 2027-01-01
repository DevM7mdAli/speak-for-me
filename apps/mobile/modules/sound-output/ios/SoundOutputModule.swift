import AVFoundation
import ExpoModulesCore
import MediaPlayer

public class SoundOutputModule: Module {
  private var volumeObservation: NSKeyValueObservation?

  public func definition() -> ModuleDefinition {
    Name("SoundOutput")

    Events("onChange")

    OnStartObserving("onChange") {
      self.volumeObservation = AVAudioSession.sharedInstance().observe(\.outputVolume) { [weak self] _, _ in
        self?.sendEvent("onChange", Self.state())
      }
    }

    OnStopObserving("onChange") {
      self.volumeObservation = nil
    }

    Function("getState") {
      return Self.state()
    }

    AsyncFunction("refresh") { () -> [String: Any] in
      Self.activateSessionIfQuiet()
      return Self.state()
    }

    AsyncFunction("raise") { () async -> [String: Any] in
      await Self.raiseVolume()
      return Self.state()
    }
  }

  private static func state() -> [String: Any] {
    return ["volume": Double(currentVolume()), "muted": false, "blocked": false]
  }

  /// `outputVolume` is only kept up to date while the session is active. Activating it would turn
  /// down music from another app, so that is left alone; speaking activates the session anyway.
  private static func activateSessionIfQuiet() {
    let session = AVAudioSession.sharedInstance()
    if !session.isOtherAudioPlaying {
      try? session.setActive(true)
    }
  }

  #if targetEnvironment(simulator)
  // The simulator has no volume. Set one with
  // `xcrun simctl spawn <device> defaults write com.devm7mdali.speakforme SoundOutputVolume 0`.
  private static var raised = false

  private static func currentVolume() -> Float {
    return raised ? 1 : UserDefaults.standard.object(forKey: "SoundOutputVolume").flatMap { Float("\($0)") } ?? 1
  }

  private static func raiseVolume() async {
    raised = !UserDefaults.standard.bool(forKey: "SoundOutputRefusesToRaise")
  }
  #else
  private static func currentVolume() -> Float {
    return AVAudioSession.sharedInstance().outputVolume
  }

  /// iOS has no call that sets the volume. Its own volume slider is the one supported control, so
  /// this moves that slider. It may stop working in a future iOS, which is why callers must check
  /// the state afterwards and tell the person to use the buttons if nothing changed.
  @MainActor
  private static func raiseVolume() async {
    activateSessionIfQuiet()
    let window = UIApplication.shared.connectedScenes
      .compactMap { ($0 as? UIWindowScene)?.keyWindow }
      .first
    guard let window else {
      return
    }
    let volumeView = MPVolumeView(frame: CGRect(x: -2000, y: -2000, width: 100, height: 40))
    window.addSubview(volumeView)
    defer { volumeView.removeFromSuperview() }

    // The slider takes the current level a moment after it is added, and would undo an earlier change.
    try? await Task.sleep(nanoseconds: 150_000_000)
    guard let slider = volumeView.subviews.compactMap({ $0 as? UISlider }).first else {
      return
    }
    slider.setValue(1, animated: false)
    slider.sendActions(for: .valueChanged)
    try? await Task.sleep(nanoseconds: 300_000_000)
  }
  #endif
}
