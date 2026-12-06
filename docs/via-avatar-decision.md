# Via avatar: decision

**Chosen: use the official React Native adapter, `@blobatar/react-native` 2.7.0, with `blobatar` 2.7.0. No hand port.**

The plan offered two paths: (a) `blobatar` output drawn with `react-native-svg`, or (b) port the drawing by hand. Neither was needed. The package ships a React Native adapter that builds real `react-native-svg` `<Path>` and `<Circle>` elements, the same renderer as the web build, so Via draws identically from the same name, palette and traits.

- Same inputs as `web/src/components/ViaAvatar.tsx`: name `"Via"`, palette `{ head: "#ee6124", eye: "#1a0d05" }`, trait `shape: 0.05`, and the same six expressions.
- Motion: `AnimatedBlobatar` (idle layer: breathe, bob, blink, glance) runs on the UI thread through Reanimated, and `animate` is ours to drive. `ViaAvatar` turns it off when the system asks for reduced motion.
- Both packages are pinned exactly (`2.7.0`, no caret): a new major redraws Via.
- Verified: unit tests (props passed, reduced motion, hidden from screen readers) and an `expo export --platform ios` bundle that includes it.
- **Not verified:** a side-by-side look against the web Via on a simulator or device, in light and dark. Do this in the Task 15 QA pass.
