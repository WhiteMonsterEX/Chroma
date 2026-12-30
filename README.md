# Chroma v1.0

[Open Chroma on GitHub Pages](https://whitemonsterex.github.io/Chroma/)

For local development, run python -m http.server 8000 in this directory and open http://localhost:8000 on the same computer. For phone use, deploy over HTTPS. No build step.

## Drawing

Mount the device parallel to the paper. Start camera, import a photo, drag to position and pinch/twist to scale and rotate. Desktop supports the wheel and arrow keys on the focused surface. Adjust offers rotation, scale, flips and reset. Lock placement before tracing. Ghost toggles the reference. Settings controls grid density, wake lock and clearing local data.

Placement is relative to the video frame. There is no paper detection. Check registration after rotating the phone, switching cameras, resuming or moving the mount. Sketch processes up to 2400 pixels on the longest side. The original file stays intact. Storage may be evicted by the browser. Use a trusted hosting origin because scripts sharing that origin can access browser storage.

## Phone checks

1. Allow the camera, verify rear view and try switching lenses.
2. Align two landmarks on paper, lock, then try dragging and toggling Ghost.
3. Collapse controls, rotate and return, then check both landmarks.
4. Background and resume. Check camera restart, wake lock and saved image after reload.
