<h1 align="center">PixelFall</h1>
<p align="center">Scatter a photo with your cursor. Pull the pieces into your fist. Open your hand and watch them fly.</p>
<p align="center">
  <strong><a href="https://kiraschima.github.io/PixelFall/?lang=en">Try PixelFall in your browser ↗</a></strong>
  &nbsp; · &nbsp; <a href="./README.ru.md">По-русски</a>
</p>

<p align="center">
  <a href="https://kiraschima.github.io/PixelFall/">
    <img width="720" src="./assets/preview.gif" alt="The tail of a blue and red betta breaks apart. The particles gather, burst outward and settle back into a fish.">
  </a>
</p>

Open the [demo](https://kiraschima.github.io/PixelFall/), sweep across the fish, then hold down anywhere on it. Release when the pixels gather. They'll fall, bounce and find their way back.

Drop in a photo or switch to **Webcam** to turn your own reflection into particles. PixelFall runs in a browser tab with no sign-in, API key or build step.

## Controls

| Effect | Mouse or touch | Webcam |
| --- | --- | --- |
| Scatter | Move the cursor or swipe | Wave an open hand |
| Attract | Press and hold | Make a fist |
| Burst | Release | Open your fist |
| Burst the entire picture | **Burst** or `Space` | `Space` |

Show one hand at a time, with the wrist in view. A green ring follows your palm. Select **Webcam** again to turn off the camera. You can still use the pointer in camera mode.

- **Tune the motion** with the sliders beside Pause. Change gravity, brush radius, force, return speed, pixel size and particle count.
- **Capture** a PNG with `S`. Press `V` for a six-second silent clip, or press it again to finish early. Recording is available where the browser supports capturing the canvas with MediaRecorder.
- **Play full screen** with `F`. Press `H` to hide or restore the controls, `P` to pause and `R` to reform the picture instantly.

## Run locally

Serve the repository over HTTP. With Python 3 installed, run

```sh
git clone https://github.com/Kiraschima/PixelFall.git
cd PixelFall
python -m http.server 8000 --bind 127.0.0.1
```

Open [localhost:8000](http://localhost:8000/). Use localhost or HTTPS for the camera. To run the gesture tests with Node.js 20 or later, use `node --test`. No package install is required.

## Under the hood

Each particle has a home coordinate, a displacement, velocity and a timer. A [WebGL 2 vertex shader](./src/particles.js) advances the physics and draws a point in one pass. Transform feedback writes the next state into a second buffer. The buffers swap each frame, so particle data stays on the GPU. The live camera supplies a new color texture as frames arrive.

On desktop, the default grid has about 240,000 particles. The highest setting simulates roughly 2.07 million. Try 60K if the frame rate dips. A [Canvas 2D fallback](./src/fallback.js) handles browsers without WebGL 2.

[Hand tracking](./src/hands.js) uses the [MediaPipe Hand Landmarker](https://ai.google.dev/edge/mediapipe/solutions/vision/hand_landmarker/web_js). It compares fingertip distance to the wrist against the middle knuckles and waits for two consistent frames before switching between a fist and an open palm.

## Privacy

Your photos, camera frames and exports stay in the browser. PixelFall never requests a microphone. After you allow camera access, the browser fetches MediaPipe Tasks Vision 0.10.32 from jsDelivr and the hand model from Google Cloud Storage. If either download fails, you can still control the camera particles with the mouse or touch.

The [demo artwork](./assets/README.md) was generated for PixelFall. The preview is a recording of the running app.
