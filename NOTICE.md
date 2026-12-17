# Source and attribution

OpenSkydive is a continuation of the author's [DSH Spacedive](https://github.com/aninstein/dsh-spacedive) work. The combined distribution uses the [GPL v3](LICENSE). The original [Spacedive notice](docs/Spacedive-LICENSE) and third-party notices are retained.

The browser dictation client in [src/voice](src/voice) is adapted from [liznee/dsh-speech-input](https://github.com/liznee/dsh-speech-input/tree/7e02c5dda159040a3c30d4d99ea14374a483fb50) v0.2.3, MIT. Its [license](src/voice/LICENSE) and [change notice](src/voice/NOTICE) apply.

[Skydive](https://openai.com/index/meet-skydive/) is an interaction reference. [dsh-skydive](https://github.com/howtomakeaname/dsh-skydive) informed the use of batch operations and streaming. [nafisfaysal/OpenSkydive](https://github.com/nafisfaysal/OpenSkydive) provided a comparison point for desktop interaction. These projects are not bundled. There is no affiliation with or endorsement by OpenAI.

[Freefall](https://github.com/walidboulanouar/freefall) informed the default local model choice. The unmodified [OnDeviceSpeech.swift](native/Freefall/OnDeviceSpeech.swift) from [Freefall 8fc22dd](https://github.com/walidboulanouar/freefall/blob/8fc22dd0255aebf05d1aa777dd2920ebdcdd472a/app/Sources/FreefallClient/OnDeviceSpeech.swift) is compiled into the native helper under the [MIT license](native/Freefall/LICENSE). OpenSkydive uses its on-device capability check, authorization, locale and request factory. Microphone capture, partial transcripts, queue commands and provider configuration are implemented here.

Optional local inference downloads [Ollama](https://github.com/ollama/ollama/releases/tag/v0.40.23) and [Qwen3-VL](https://ollama.com/library/qwen3-vl:4b-instruct) separately. Their terms apply to those downloads.
