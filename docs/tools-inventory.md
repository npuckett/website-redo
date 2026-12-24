# Tools inventory

Compiled 24 December 2026 from the `npuckett`, `socialbodylab` and `DigitalFuturesOCADU` accounts on GitHub, plus the CV.

- Every link below was checked signed out, and every repo listed is public. npmjs.com blocks scripted checks, so those packages were confirmed through the npm registry instead. Tools without a public repo are in "Current entries with no repo link".
- **Key** marks the tools recommended for the Tools page (`"key": true` in `content/tools.json`). The final number of key tools is still to be decided.
- Years for repo-backed tools come from commit dates. Years for older tools come from the CV.
- "Site" says whether the tool is in the `index` of `content/tools.json`.

## Recommended key tools

| Tool | Why |
|---|---|
| PrimusCentral | The largest tool here: 164 commits, packaged macOS releases up to v0.99, built for live performance |
| PrimusNode | The hardware half of the same system, and one of few hardware entries |
| P5-Phone | Most-starred repo (10), published on npm, with a large example gallery |
| The Arduino Library | Live at its own domain and updated hourly |
| Preposition Programming | Live at its own domain, complete, and needs no explanation to try |
| Multi-Person LIDAR | Links the tool to Lidar Research and Pulse V2, with public code |
| WebGUI | Second most-starred repo (7), in the Arduino Library Manager |
| TinyFilmFestival | In the Arduino Library Manager, 17 registered versions, full documentation site |
| Spatial Context Modeller | Runs in the browser with nothing to install, and shows the current spatial and AI work |

The DropCeiling Controller and DropCeiling Lighting Control are also strong candidates. They are not marked until the number of key tools is decided.

## Lighting & Show Control

| Tool | What it does | Language / platform | Years | Repo | Demo, docs or download | Site |
|---|---|---|---|---|---|---|
| **PrimusCentral** (Key) | Web-based control of LED costumes: clips, looks, cues, OSC input, Art-Net output | Python, HTML, ESP32 | 2026– | [PrimusV3](https://github.com/socialbodylab/PrimusV3) | [Releases](https://github.com/socialbodylab/PrimusV3/releases/latest) | Yes |
| **PrimusNode** (Key, hardware) | Wireless receiver that drives two LED outputs from Art-Net. Designer: Juan Sulca | ESP32, KiCad | 2026 | [Firmware](https://github.com/socialbodylab/PrimusV3), [board files on a branch](https://github.com/socialbodylab/PrimusV3/tree/controller-hardware) | None found | Yes |
| RadiusCentral | Audio playback and cue control for wearable sound devices, on the same backend as PrimusCentral | Python, HTML, ESP32 | 2026 | [PrimusV3](https://github.com/socialbodylab/PrimusV3) | [Releases](https://github.com/socialbodylab/PrimusV3/releases/latest) | Yes |
| DeviceManager | Monitors, configures and updates Primus and Radius devices by performer | Python, HTML | 2026 | [PrimusV3](https://github.com/socialbodylab/PrimusV3) | [Releases](https://github.com/socialbodylab/PrimusV3/releases/latest) | No, part of the Primus set |
| Costume Lighting Controls | First public version of the Primus system: desktop controller and Wi-Fi receiver | Processing, Arduino | 2025 | [primus-makeEdition](https://github.com/socialbodylab/primus-makeEdition) | [Releases](https://github.com/socialbodylab/primus-makeEdition/releases/latest) | Yes |
| tdprimus | Drives Primus receivers from TouchDesigner | Python, TouchDesigner | 2026 | [tdprimus](https://github.com/npuckett/tdprimus) | None | No, still in progress |
| Pixel Mapper | Samples live video and sends LED colors to several devices over OSC | Processing, Arduino | 2022 | [tapestry, `colorRelay_7`](https://github.com/npuckett/tapestry/tree/main/Processing/colorRelay_7) | None | Yes |
| FlipDot Controller | Draws from Processing to AlfaZeta flipdot panels | Processing | 2019 (repo starts 2016) | [flipDots_mouseFollow](https://github.com/npuckett/flipDots_mouseFollow) | None | Yes |

## Tracking & Sensing

| Tool | What it does | Language / platform | Years | Repo | Demo, docs or download | Site |
|---|---|---|---|---|---|---|
| Multi-Camera Homography System | Tracks people across security cameras calibrated to a shared floor plan | Python, OpenCV, CUDA | 2026 | [Drop-Ceiling](https://github.com/npuckett/Drop-Ceiling) (`calibration/`, `IO/`) | None | Yes |
| **Multi-Person LIDAR** (Key) | Tracks people in a room from RPLidar data, with zones, masks and OSC output | Processing | 2020 on the CV; repo 2022–23 | [lidarInteraction](https://github.com/npuckett/lidarInteraction) | None | Yes |
| UWB-MaUWB-AT | Simplifies positioning with Makerfabs Ultra Wide Band boards | Arduino, ESP32 | 2025 | [UWB-MaUWB-AT](https://github.com/socialbodylab/UWB-MaUWB-AT) | [Arduino registry](https://docs.arduino.cc/libraries/uwb-mauwb-at/) | Yes |
| RD03D | Reads up to three targets from the RD-03D 24 GHz radar | Arduino, ESP32 | 2025 | [RD03D](https://github.com/npuckett/RD03D) | None | Yes |

## Phone & Browser Libraries

| Tool | What it does | Language / platform | Years | Repo | Demo, docs or download | Site |
|---|---|---|---|---|---|---|
| **P5-Phone** (Key) | Phone sensors, permissions and gesture handling for p5.js | JavaScript | 2025– | [p5-phone](https://github.com/npuckett/p5-phone) | [Examples](https://npuckett.github.io/p5-phone/examples/homepage/), [npm](https://www.npmjs.com/package/p5-phone) | Yes |
| Three-Phone | The same approach for three.js scenes | JavaScript | 2026 | [three-phone](https://github.com/npuckett/three-phone) | [Examples](https://npuckett.github.io/three-phone/examples/homepage/), [npm](https://www.npmjs.com/package/three-phone) | Yes |
| P5PhoneBLE | Exchanges typed values between an Arduino and a phone sketch over Bluetooth | Arduino | 2026 | [P5PhoneBLE](https://github.com/npuckett/P5PhoneBLE) | None | Yes |

`mobile-p5-permissions` (DigitalFuturesOCADU) is the earlier name of P5-Phone.

## Arduino Libraries

| Tool | What it does | Language / platform | Years | Repo | Demo, docs or download | Site |
|---|---|---|---|---|---|---|
| **WebGUI** (Key) | Serves buttons, sliders and readouts from the board to a browser | Arduino | 2025 | [WebGUI](https://github.com/npuckett/WebGUI) | [Arduino registry](https://docs.arduino.cc/libraries/webgui/) | Yes |
| **TinyFilmFestival** (Key) | Animation and drawing on the UNO R4 WiFi LED matrix | Arduino UNO R4 WiFi | 2025–26 | [TinyFilmFestival](https://github.com/DigitalFuturesOCADU/TinyFilmFestival) | [Documentation](https://digitalfuturesocadu.github.io/TinyFilmFestival/docs/), [Arduino registry](https://docs.arduino.cc/libraries/tinyfilmfestival/) | Yes |
| You've Been Notified | Keyframe animation for servos and LEDs, cued by a real-time clock | Arduino | 2025 | [YouveBeenNotified](https://github.com/DigitalFuturesOCADU/YouveBeenNotified) | [Arduino registry](https://docs.arduino.cc/libraries/youvebeennotified/) | Yes |
| AltController | Custom keyboard controllers from simple switches | Arduino | 2024–25 | [AltController](https://github.com/DigitalFuturesOCADU/AltController) | [Arduino registry](https://docs.arduino.cc/libraries/altcontroller/) | Yes |
| Animation Tools | Oscillation and keyframe timelines for servos, LEDs, steppers and buzzers | Arduino | 2018–24 | [arduinoAnimation](https://github.com/npuckett/arduinoAnimation) | [Arduino registry](https://docs.arduino.cc/libraries/animation-tools/) | Yes |

## Robotics & Actuation

| Tool | What it does | Language / platform | Years | Repo | Demo, docs or download | Site |
|---|---|---|---|---|---|---|
| UR Robot Bridge | Turns OSC or WebSocket messages from creative coding tools into bounded robot motion | Python, macOS | 2026 | [ur-robot-bridge](https://github.com/DigitalFuturesOCADU/ur-robot-bridge) | [Website](https://digitalfuturesocadu.github.io/ur-robot-bridge/) | Yes |

UR Robot Bridge is not marked key because its README says it has not driven a real arm yet. It would be a good addition once it has.

## Modelling & Simulation

| Tool | What it does | Language / platform | Years | Repo | Demo, docs or download | Site |
|---|---|---|---|---|---|---|
| **Spatial Context Modeller** (Key) | Models a physical space and exports it as context for AI agents | JavaScript, React, three.js | 2026 | [spatial-context-modeller](https://github.com/npuckett/spatial-context-modeller) | [Live editor](https://npuckett.github.io/spatial-context-modeller/) | Yes |
| vmap | Renders an OpenStreetMap area as an editable PDF or SVG map | Python | 2026 | [mapConverter](https://github.com/npuckett/mapConverter) | None | Yes |
| SVG Plan Annotator | Labels plan drawings so an agent can read zones and devices | HTML, JavaScript | 2026 | [svgAnnotator](https://github.com/npuckett/svgAnnotator) | [Live tool](https://npuckett.github.io/svgAnnotator/tool/svg-annotator2.html) | No, Spatial Context Modeller also has an SVG annotator |

## Teaching & Workflow

| Tool | What it does | Language / platform | Years | Repo | Demo, docs or download | Site |
|---|---|---|---|---|---|---|
| **The Arduino Library** (Key) | Searchable, self-updating catalog of Arduino libraries, with an MCP server for AI agents | TypeScript | 2025 on the CV; still updated | [arduino-libBrowser](https://github.com/npuckett/arduino-libBrowser) | [thearduinolibrary.com](https://thearduinolibrary.com/) | Yes |
| **Preposition Programming** (Key) | 24 interactive tutorials that explain code through prepositions | JavaScript, p5.js | 2025 on the CV; repo to 2026 | [preposition-programming](https://github.com/npuckett/preposition-programming) | [prepositionprogramming.com](https://prepositionprogramming.com/) | Yes |
| DF Pong | Two-player browser game for handmade Bluetooth controllers, with a companion Arduino library | JavaScript, Arduino | 2024–26 | [df-pong](https://github.com/DigitalFuturesOCADU/df-pong), [df-pong-controller](https://github.com/DigitalFuturesOCADU/df-pong-controller) | [Play](https://digitalfuturesocadu.github.io/df-pong/game/cc26/), [Arduino registry](https://docs.arduino.cc/libraries/dfpongcontroller/) | Yes |
| Canvas Design Agent | Designs Canvas LMS courses as plain files, visually or with an AI agent | Python, HTML, macOS | 2026 | [canvas-design-agent](https://github.com/npuckett/canvas-design-agent), [course template](https://github.com/npuckett/canvas-course-template) | [Documentation](https://npuckett.github.io/canvas-design-agent/docs/) | Yes |
| P5 Web Editor Sync | Batch publishes local sketches to the p5 Web Editor | JavaScript, Node | 2026 | [p5-webeditor-sync](https://github.com/npuckett/p5-webeditor-sync) | [npm](https://www.npmjs.com/package/p5-webeditor-sync) | Yes |
| Fritzing Pressure Sensor Part Maker | Generates Fritzing parts for handmade Velostat sensors | Python | 2026 | [fritzing-pressureSensor-part-maker](https://github.com/npuckett/fritzing-pressureSensor-part-maker) | None | Yes |
| Deadlines | Desktop widget for upcoming deadlines | Swift, macOS | 2026 | [deadline-board](https://github.com/npuckett/deadline-board) | [Download](https://github.com/npuckett/deadline-board/releases/latest) | Yes |
| OPEN Show archive | Archive of the Digital Futures OPEN Show and the tools that run it | JavaScript, Astro | 2026 | [openShow](https://github.com/DigitalFuturesOCADU/openShow) | [Site](https://digitalfuturesocadu.github.io/openShow/) | No, an institutional archive |
| Thesis Archive | Browsable archive of Digital Futures graduate theses | TypeScript | 2026 | [thesisArchive](https://github.com/DigitalFuturesOCADU/thesisArchive) | [Site](https://digitalfuturesocadu.github.io/thesisArchive/) | No, an institutional archive |

## Drop Ceiling repos

The site lists three Drop Ceiling tools: DropCeiling Lighting Control and DropCeiling Controller (Lighting & Show Control), and DropCeiling Panel Connector (Fabrication).

| Repo | What it holds |
|---|---|
| [Drop-Ceiling](https://github.com/npuckett/Drop-Ceiling) | Installation software, print files, and multi-camera tracking with marker calibration |
| [Drop-Ceiling-Controller](https://github.com/npuckett/Drop-Ceiling-Controller) | Eight-channel Art-Net to 0–10 V controller |
| [DropCeiling](https://github.com/npuckett/DropCeiling) | Arduino library for the controller, in the Arduino registry |
| [DropCeiling-Data](https://github.com/npuckett/DropCeiling-Data) | Run data, figures and findings |
| [Drop-Ceiling-DEV](https://github.com/npuckett/Drop-Ceiling-DEV), [DC-BoardDev](https://github.com/npuckett/DC-BoardDev) | Early development |

## Current entries with no repo link

| Entry | Type | What was found |
|---|---|---|
| P5-UWB | Tracking & Sensing | No packaged p5.js library in any `socialbodylab` repo or branch. The closest match is a set of standalone p5 sketches in [ultrawideband-interactions](https://github.com/socialbodylab/ultrawideband-interactions), committed by Juan Sulca |
| DMX Plan | Lighting & Show Control | No public repo |
| RFID Studio | Lighting & Show Control | None |
| LED Animation System | Lighting & Show Control | None |
| Breath to Light | Tracking & Sensing | None |
| Algae Health Control | Robotics & Actuation | None |
| LIDAR to multiServo | Robotics & Actuation | None |
| Multi-Robot Control | Robotics & Actuation | None |
| Auxetic Controller | Robotics & Actuation | None |
| Algae Flow Simulator | Modelling & Simulation | None |
| MayaComponents | Modelling & Simulation | None |
| FlightControl | Modelling & Simulation | None |
| BlackBox Curing Controller | Fabrication | None |
| Fab Nodes | Fabrication | None. Its page says the 3D models are freely downloadable, but no download link was found |

Of the featured pages, Kinect Research Framework also has no repo.

## Notes

- **Multi-Person LIDAR:** the work predates the public repo (March 2022 to April 2023). The site keeps the 2020 date from the CV and links that repo. The repo contains no shader files, although the listed stack includes GLSL.
- **PrimusNode:** the KiCad files are on the `controller-hardware` branch of PrimusV3, not on `main`. The site links to the main repo.
- **FlipDot Controller:** the repo holds a basic single-panel example, not the full control system described.
- **RD03D and P5PhoneBLE:** both READMEs say to install from the Arduino Library Manager, but neither was in the registry index on 24 December 2026.
- **UWB-MaUWB-AT:** its registry entry still has a placeholder website address (`github.com/yourusername/...`).

## Left out

- **Course and workshop repos:** `atelier1-*`, `CC20xx`, `PhysComp*`, `Workshop2code`, `canvasWorkshopDev`, `Workshop-canvas-design-agent`, `mlphone`, `reactive-interactive`, `oshwaTalk`, `itpcamp_sharedspacesonline`, `HelloSensors`, `ML5`, `webSerial`, `p5pubnub`, `P5-Phone-Interactions`, `vsCodeSetup`.
- **Example collections:** `browserCV-2026` is substantial and has its own [site](https://npuckett.github.io/browserCV-2026/), but it is a set of teaching examples, not a tool.
- **Tests and scratch:** `ardTests`, `ml5experiments`, `mondayDev`, `mondaything`, `2ndBest`, `bestMondayEver`, `october1class`, `tuesdayTestday`, `thursdayLantern`, `agentyTestDay`, `my-phone-sketch`, `testing12`, `w2c`, `pages-*-test`, `phonestart-pages-test`, `ubiComp`.
- **Prototypes and studies:** `imagerMux`, `pyLidarTracking`, `modbusClient_readJointAngles`, `esp32-pxl8`, `operaDemo`, `operaInterface`, `PrimusV2dev`, `setupLinuxBox1`, `orbench` (no README).
- **Empty or placeholder repos:** `lidarServer`, `RD03D-Arduino`, `dcDiagramMachine`, `nodeVercelTemplate`, `imagedatabaseExample`.
- **Forks and other people's work:** `p5.js-website`, `p5.party`, `library-registry`, `OSCTest`, `rplidar_sdk`, `igoesocket`.
- **Duplicates:** `npuckett/AltController`, replaced by the DigitalFuturesOCADU version, and `Pong-Controller`, now covered by DF Pong.
- **Social Body Lab tools with no commits from `npuckett`:** Kinetic Wearables Toolkit, buzz-bites, Pleat Generator, and the Monarch repos.
